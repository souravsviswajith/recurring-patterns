import React, { useMemo, useState } from 'react';
import { Play, RotateCcw, CheckCircle2, AlertTriangle } from 'lucide-react';
import {
  calculateScalingExponent,
  SIGNAL_PRESETS,
  SignalPresetKey,
} from '../uprp/timeSeries';
import { runNotebookValidationSuite, ValidationTestResult } from '../uprp/validation';

export const DFAScalingView: React.FC = () => {
  const [presetKey, setPresetKey] = useState<SignalPresetKey | 'custom'>('white_noise');
  const [sampleLength, setSampleLength] = useState<number>(100);
  const [seed, setSeed] = useState<number>(42);
  const [customInput, setCustomInput] = useState<string>('');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [validationResults, setValidationResults] = useState<ValidationTestResult[] | null>(null);

  const activeSeries = useMemo<{ data: number[]; parseError: string | null }>(() => {
    if (presetKey === 'custom') {
      const tokens = customInput
        .split(/[\s,;]+/)
        .map((s) => s.trim())
        .filter(Boolean);
      const parsed = tokens.map(Number);
      if (parsed.some((n) => Number.isNaN(n))) {
        return { data: [], parseError: 'Custom series contains non-numeric tokens.' };
      }
      return { data: parsed, parseError: null };
    }
    const preset = SIGNAL_PRESETS.find((p) => p.key === presetKey) ?? SIGNAL_PRESETS[0];
    return { data: preset.generate(sampleLength, seed), parseError: null };
  }, [presetKey, sampleLength, seed, customInput]);

  const analysis = useMemo(() => {
    if (activeSeries.parseError) {
      return { result: null, error: activeSeries.parseError };
    }
    try {
      return { result: calculateScalingExponent(activeSeries.data), error: null };
    } catch (err) {
      return {
        result: null,
        error: err instanceof Error ? err.message : 'Unable to compute scaling exponent.',
      };
    }
  }, [activeSeries]);

  const handleSelectPreset = (key: SignalPresetKey) => {
    const preset = SIGNAL_PRESETS.find((p) => p.key === key);
    setPresetKey(key);
    if (preset) {
      setSampleLength(preset.defaultLength);
    }
    setHoveredIdx(null);
  };

  const handleSwitchToCustomWithCurrent = () => {
    setCustomInput(activeSeries.data.slice(0, 120).join(', '));
    setPresetKey('custom');
    setHoveredIdx(null);
  };

  const handleRunValidation = () => {
    setValidationResults(runNotebookValidationSuite());
  };

  // SVG Geometry for Log-Log DFA Plot
  const chartW = 640;
  const chartH = 300;
  const padL = 58;
  const padR = 24;
  const padT = 22;
  const padB = 42;
  const innerW = chartW - padL - padR;
  const innerH = chartH - padT - padB;

  const plotCoords = useMemo(() => {
    if (!analysis.result || analysis.result.points.length === 0) return null;
    const pts = analysis.result.points;
    const minX = Math.min(...pts.map((p) => p.logScale));
    const maxX = Math.max(...pts.map((p) => p.logScale));
    const allY = pts.flatMap((p) => [p.logFluctuation, p.fittedLogFluctuation]);
    const minY = Math.min(...allY);
    const maxY = Math.max(...allY);

    const xSpan = Math.max(0.1, maxX - minX);
    const ySpan = Math.max(0.1, maxY - minY);
    const xPad = xSpan * 0.08;
    const yPad = ySpan * 0.14;

    const toX = (lx: number) =>
      padL + ((lx - (minX - xPad)) / (xSpan + 2 * xPad)) * innerW;
    const toY = (ly: number) =>
      padT + innerH - ((ly - (minY - yPad)) / (ySpan + 2 * yPad)) * innerH;

    return {
      minX: minX - xPad,
      maxX: maxX + xPad,
      minY: minY - yPad,
      maxY: maxY + yPad,
      toX,
      toY,
      points: pts.map((p) => ({
        ...p,
        cx: toX(p.logScale),
        cy: toY(p.logFluctuation),
        fitY: toY(p.fittedLogFluctuation),
      })),
    };
  }, [analysis.result, innerW, innerH]);

  // SVG Geometry for Cumulative Profile / Raw Signal Sparkline
  const waveGeometry = useMemo(() => {
    if (!analysis.result) return null;
    const raw = activeSeries.data;
    const profile = analysis.result.centered_cumulative_profile;
    const w = 640;
    const h = 136;
    const pL = 58;
    const pR = 24;
    const pT = 16;
    const pB = 24;
    const iw = w - pL - pR;
    const ih = h - pT - pB;

    const buildPath = (arr: number[]) => {
      const minV = Math.min(...arr);
      const maxV = Math.max(...arr);
      const span = Math.max(1e-6, maxV - minV);
      return arr
        .map((v, i) => {
          const x = pL + (i / Math.max(1, arr.length - 1)) * iw;
          const y = pT + ih - ((v - minV) / span) * ih;
          return `${i === 0 ? 'M' : 'L'}${x.toFixed(2)},${y.toFixed(2)}`;
        })
        .join(' ');
    };

    return {
      w,
      h,
      rawPath: buildPath(raw),
      profilePath: buildPath(profile),
    };
  }, [analysis.result, activeSeries.data]);

  const hoveredPoint =
    hoveredIdx !== null && plotCoords ? plotCoords.points[hoveredIdx] ?? null : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 border-b border-slate-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 text-balance">
            Detrended Fluctuation Analysis (DFA) Console
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-600">
            Replicates <span className="font-mono text-slate-800">calculate_scaling_exponent</span> to
            quantify power-law fluctuation scaling across logarithmic window sizes.
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleRunValidation}
            className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Play className="h-3.5 w-3.5 text-blue-600" />
            Run Notebook Test Suite
          </button>
        </div>
      </div>

      {validationResults && (
        <section className="rounded-lg border border-slate-200 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              <h2 className="text-sm font-semibold text-slate-900">
                Verification Suite Results (Ported from pytest)
              </h2>
            </div>
            <div className="flex items-center gap-3 text-xs font-mono tabular-nums text-slate-600">
              <span>
                {validationResults.filter((r) => r.passed).length}/{validationResults.length} passed
              </span>
              <button
                type="button"
                onClick={() => setValidationResults(null)}
                className="text-slate-500 underline hover:text-slate-800 cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          </div>
          <div className="mt-3 divide-y divide-slate-100">
            {validationResults.map((item) => (
              <div
                key={item.id}
                className="flex flex-col gap-1 py-2.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs">
                    <span
                      className={`font-mono font-semibold ${
                        item.passed ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      {item.passed ? '● PASS' : '✖ FAIL'}
                    </span>
                    <span className="text-slate-400">·</span>
                    <span className="text-slate-500">{item.suite}</span>
                    <span className="text-slate-400">·</span>
                    <span className="font-medium text-slate-900">{item.name}</span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-600 font-mono">{item.detail}</p>
                </div>
                <span className="text-xs font-mono tabular-nums text-slate-400 shrink-0">
                  {item.durationMs.toFixed(2)} ms
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Asymmetric Split Console */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* Left Control & Parameter Column */}
        <aside className="rounded-lg border border-slate-200 bg-white p-5 lg:col-span-4 space-y-5">
          <div>
            <h2 className="text-xs font-semibold tracking-wider uppercase text-slate-500">
              Signal Generator & Input
            </h2>
            <div className="mt-3 space-y-1.5">
              {SIGNAL_PRESETS.map((preset) => {
                const active = presetKey === preset.key;
                return (
                  <button
                    key={preset.key}
                    type="button"
                    onClick={() => handleSelectPreset(preset.key)}
                    className={`w-full rounded-md border px-3 py-2.5 text-left transition-colors cursor-pointer ${
                      active
                        ? 'border-blue-600 bg-blue-50/70 text-slate-900'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold">{preset.label}</span>
                      <span className="text-[11px] font-mono tabular-nums text-slate-500 shrink-0">
                        {preset.expectedAlpha}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
                      {preset.description}
                    </p>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={handleSwitchToCustomWithCurrent}
                className={`w-full rounded-md border px-3 py-2.5 text-left transition-colors cursor-pointer ${
                  presetKey === 'custom'
                    ? 'border-blue-600 bg-blue-50/70 text-slate-900'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold">Custom Empirical Series</span>
                  <span className="text-[11px] font-mono text-slate-500">CSV / Paste</span>
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
                  Paste numeric measurements (requires ≥ 10 samples).
                </p>
              </button>
            </div>
          </div>

          {presetKey !== 'custom' ? (
            <div className="space-y-4 border-t border-slate-100 pt-4">
              <div>
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="dfa-samples" className="font-medium text-slate-700">
                    Sample Count (N)
                  </label>
                  <span className="font-mono tabular-nums text-slate-900 font-semibold">
                    {sampleLength} pts
                  </span>
                </div>
                <input
                  id="dfa-samples"
                  type="range"
                  min={20}
                  max={1024}
                  step={4}
                  value={sampleLength}
                  onChange={(e) => setSampleLength(Number(e.target.value))}
                  className="mt-2 w-full accent-blue-600 cursor-pointer"
                />
                <div className="mt-1 flex justify-between text-[11px] font-mono text-slate-400">
                  <span>20</span>
                  <span>256</span>
                  <span>512</span>
                  <span>1024</span>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3">
                <label htmlFor="dfa-seed" className="text-xs font-medium text-slate-700">
                  PRNG Seed
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="dfa-seed"
                    type="number"
                    value={seed}
                    onChange={(e) => setSeed(Number(e.target.value) || 0)}
                    className="w-24 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-right font-mono text-xs tabular-nums text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setSeed((s) => s + 1)}
                    title="Increment PRNG seed"
                    className="rounded-md border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="border-t border-slate-100 pt-4">
              <div className="flex items-center justify-between">
                <label htmlFor="custom-series" className="text-xs font-medium text-slate-700">
                  Numeric Sequence
                </label>
                <button
                  type="button"
                  onClick={() => setCustomInput('1, 2, 3')}
                  className="text-[11px] font-mono text-blue-600 hover:underline cursor-pointer"
                >
                  Test &lt;10 guard
                </button>
              </div>
              <textarea
                id="custom-series"
                rows={5}
                value={customInput}
                onChange={(e) => setCustomInput(e.target.value)}
                placeholder="Enter comma or space separated numbers, e.g. 0.41, -0.12, 1.05..."
                className="mt-2 w-full rounded-md border border-slate-300 bg-slate-50 p-2.5 font-mono text-xs text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
              />
            </div>
          )}
        </aside>

        {/* Main Analytical Viewport */}
        <div className="space-y-6 lg:col-span-8">
          {/* Metric Strip */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-lg border border-slate-200 bg-white p-4">
              <div className="text-[11px] font-medium tracking-wider uppercase text-slate-500">
                Scaling Exponent (α)
              </div>
              <div className="mt-1.5 flex items-baseline">
                <span className="font-mono text-2xl font-semibold tabular-nums text-slate-900">
                  {analysis.result ? analysis.result.scaling_exponent.toFixed(4) : '—'}
                </span>
                <span className="ml-2 font-mono text-xs text-slate-400">DFA-1</span>
              </div>
              <div className="mt-1 text-xs text-slate-600">
                {analysis.result ? analysis.result.regime_label : 'Awaiting valid series'}
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-white p-4">
              <div className="text-[11px] font-medium tracking-wider uppercase text-slate-500">
                Log-Log Fit (R²)
              </div>
              <div className="mt-1.5 flex items-baseline">
                <span className="font-mono text-2xl font-semibold tabular-nums text-slate-900">
                  {analysis.result ? analysis.result.r_squared.toFixed(4) : '—'}
                </span>
                <span className="ml-2 font-mono text-xs text-slate-400">Pearson²</span>
              </div>
              <div className="mt-1 text-xs font-mono text-slate-500 tabular-nums">
                {analysis.result
                  ? `Intercept: ${analysis.result.intercept.toFixed(4)}`
                  : 'Linear regression residual'}
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-white p-4">
              <div className="text-[11px] font-medium tracking-wider uppercase text-slate-500">
                Window Resolution
              </div>
              <div className="mt-1.5 flex items-baseline">
                <span className="font-mono text-2xl font-semibold tabular-nums text-slate-900">
                  {analysis.result ? analysis.result.points.length : '0'}
                </span>
                <span className="ml-2 font-mono text-xs text-slate-400">
                  scales / N={activeSeries.data.length}
                </span>
              </div>
              <div className="mt-1 text-xs text-slate-600">
                Log-spaced segments (10 to N/4)
              </div>
            </div>
          </div>

          {analysis.error ? (
            <div className="rounded-lg border border-rose-200 bg-rose-50/70 p-6">
              <div className="flex items-start gap-3">
                <AlertTriangle className="mt-0.5 h-5 w-5 text-rose-600 shrink-0" />
                <div>
                  <h3 className="text-sm font-semibold text-rose-900">
                    Analysis Guard Triggered
                  </h3>
                  <p className="mt-1 font-mono text-xs text-rose-800">{analysis.error}</p>
                </div>
              </div>
            </div>
          ) : (
            analysis.result &&
            plotCoords && (
              <>
                {/* Log-Log Scaling Plot */}
                <section className="rounded-lg border border-slate-200 bg-white p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900">
                        Power-Law Fluctuation Scaling: ln F(s) vs. ln(s)
                      </h3>
                      <p className="text-xs text-slate-500">
                        Hover over scale nodes to inspect window RMS residuals and segment counts.
                      </p>
                    </div>
                    <div className="flex items-center gap-4 text-xs text-slate-600">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="inline-block h-0.5 w-4 bg-blue-600" />
                        OLS Fit (α={analysis.result.scaling_exponent.toFixed(2)})
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="inline-block h-2 w-2 rounded-full bg-cyan-600" />
                        Empirical F(s)
                      </span>
                    </div>
                  </div>

                  <div className="relative">
                    <svg
                      viewBox={`0 0 ${chartW} ${chartH}`}
                      className="w-full h-auto cursor-crosshair select-none"
                      role="img"
                      aria-label="Log-log DFA scaling plot"
                    >
                      {/* Horizontal & Vertical Hairline Grid */}
                      {[0.2, 0.4, 0.6, 0.8].map((t) => {
                        const y = padT + t * innerH;
                        const val = plotCoords.maxY - t * (plotCoords.maxY - plotCoords.minY);
                        return (
                          <g key={`hy-${t}`}>
                            <line
                              x1={padL}
                              y1={y}
                              x2={chartW - padR}
                              y2={y}
                              stroke="#E2E8F0"
                              strokeWidth="1"
                            />
                            <text
                              x={padL - 8}
                              y={y + 4}
                              textAnchor="end"
                              className="fill-slate-400 font-mono text-[10px]"
                            >
                              {val.toFixed(2)}
                            </text>
                          </g>
                        );
                      })}

                      {plotCoords.points.map((pt, idx) => (
                        <g key={`vx-${pt.scale}`}>
                          <line
                            x1={pt.cx}
                            y1={padT}
                            x2={pt.cx}
                            y2={chartH - padB}
                            stroke="#F1F5F9"
                            strokeWidth="1"
                          />
                          {(idx === 0 ||
                            idx === plotCoords.points.length - 1 ||
                            idx % 2 === 0) && (
                            <text
                              x={pt.cx}
                              y={chartH - padB + 16}
                              textAnchor="middle"
                              className="fill-slate-400 font-mono text-[10px]"
                            >
                              {pt.logScale.toFixed(2)}
                            </text>
                          )}
                        </g>
                      ))}

                      {/* Axes */}
                      <line
                        x1={padL}
                        y1={padT}
                        x2={padL}
                        y2={chartH - padB}
                        stroke="#CBD5E1"
                        strokeWidth="1"
                      />
                      <line
                        x1={padL}
                        y1={chartH - padB}
                        x2={chartW - padR}
                        y2={chartH - padB}
                        stroke="#CBD5E1"
                        strokeWidth="1"
                      />

                      <text
                        x={padL + innerW / 2}
                        y={chartH - 6}
                        textAnchor="middle"
                        className="fill-slate-500 font-mono text-[10px]"
                      >
                        ln(scale s)
                      </text>
                      <text
                        x={14}
                        y={padT + innerH / 2}
                        textAnchor="middle"
                        transform={`rotate(-90 14 ${padT + innerH / 2})`}
                        className="fill-slate-500 font-mono text-[10px]"
                      >
                        ln F(s)
                      </text>

                      {/* Fitted OLS Line */}
                      {plotCoords.points.length >= 2 && (
                        <line
                          x1={plotCoords.points[0].cx}
                          y1={plotCoords.points[0].fitY}
                          x2={plotCoords.points[plotCoords.points.length - 1].cx}
                          y2={plotCoords.points[plotCoords.points.length - 1].fitY}
                          stroke="#2563EB"
                          strokeWidth="2"
                        />
                      )}

                      {/* Crosshair for hovered point */}
                      {hoveredPoint && (
                        <g>
                          <line
                            x1={hoveredPoint.cx}
                            y1={padT}
                            x2={hoveredPoint.cx}
                            y2={chartH - padB}
                            stroke="#94A3B8"
                            strokeDasharray="3 3"
                            strokeWidth="1"
                          />
                          <line
                            x1={padL}
                            y1={hoveredPoint.cy}
                            x2={chartW - padR}
                            y2={hoveredPoint.cy}
                            stroke="#94A3B8"
                            strokeDasharray="3 3"
                            strokeWidth="1"
                          />
                        </g>
                      )}

                      {/* Empirical Data Nodes */}
                      {plotCoords.points.map((pt, idx) => {
                        const isHovered = hoveredIdx === idx;
                        return (
                          <g
                            key={pt.scale}
                            onMouseEnter={() => setHoveredIdx(idx)}
                            onMouseLeave={() => setHoveredIdx(null)}
                          >
                            <circle
                              cx={pt.cx}
                              cy={pt.cy}
                              r={isHovered ? 6 : 4.5}
                              fill={isHovered ? '#0891B2' : '#FFFFFF'}
                              stroke="#0891B2"
                              strokeWidth="2"
                            />
                            <circle cx={pt.cx} cy={pt.cy} r={14} fill="transparent" />
                          </g>
                        );
                      })}
                    </svg>

                    {hoveredPoint && (
                      <div className="mt-2 flex flex-wrap items-center gap-4 rounded border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs tabular-nums text-slate-700">
                        <span>s = {hoveredPoint.scale}</span>
                        <span className="text-slate-300">·</span>
                        <span>segments = {hoveredPoint.segments}</span>
                        <span className="text-slate-300">·</span>
                        <span>F(s) = {hoveredPoint.fluctuation.toFixed(4)}</span>
                        <span className="text-slate-300">·</span>
                        <span>
                          ({hoveredPoint.logScale.toFixed(3)}, {hoveredPoint.logFluctuation.toFixed(3)})
                        </span>
                      </div>
                    )}
                  </div>
                </section>

                {/* Signal & Integrated Profile */}
                {waveGeometry && (
                  <section className="rounded-lg border border-slate-200 bg-white p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2">
                      <h3 className="text-sm font-semibold text-slate-900">
                        Input Sequence &amp; Centered Cumulative Profile y(k)
                      </h3>
                      <div className="flex items-center gap-4 text-xs text-slate-600">
                        <span className="inline-flex items-center gap-1.5">
                          <span className="inline-block h-0.5 w-4 bg-slate-400" />
                          Raw x(t)
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <span className="inline-block h-0.5 w-4 bg-cyan-600" />
                          Integrated Profile y(k)
                        </span>
                      </div>
                    </div>
                    <svg viewBox={`0 0 ${waveGeometry.w} ${waveGeometry.h}`} className="w-full h-auto">
                      <path
                        d={waveGeometry.rawPath}
                        fill="none"
                        stroke="#94A3B8"
                        strokeWidth="1.2"
                        opacity="0.7"
                      />
                      <path
                        d={waveGeometry.profilePath}
                        fill="none"
                        stroke="#0891B2"
                        strokeWidth="1.75"
                      />
                    </svg>
                  </section>
                )}

                {/* Scale Table */}
                <section className="rounded-lg border border-slate-200 bg-white overflow-hidden">
                  <div className="border-b border-slate-200 px-5 py-3">
                    <h3 className="text-sm font-semibold text-slate-900">
                      Window Fluctuation Telemetry
                    </h3>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
                        <tr>
                          <th className="px-5 py-2.5 font-medium">Scale (s)</th>
                          <th className="px-5 py-2.5 font-medium">Segments</th>
                          <th className="px-5 py-2.5 font-medium">RMS F(s)</th>
                          <th className="px-5 py-2.5 font-medium">ln(s)</th>
                          <th className="px-5 py-2.5 font-medium">ln F(s)</th>
                          <th className="px-5 py-2.5 font-medium">OLS Fit</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 font-mono tabular-nums text-slate-700">
                        {analysis.result.points.map((pt) => (
                          <tr key={pt.scale} className="hover:bg-slate-50/80">
                            <td className="px-5 py-2 font-semibold text-slate-900">{pt.scale}</td>
                            <td className="px-5 py-2">{pt.segments}</td>
                            <td className="px-5 py-2">{pt.fluctuation.toFixed(5)}</td>
                            <td className="px-5 py-2">{pt.logScale.toFixed(4)}</td>
                            <td className="px-5 py-2">{pt.logFluctuation.toFixed(4)}</td>
                            <td className="px-5 py-2 text-blue-700">
                              {pt.fittedLogFluctuation.toFixed(4)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              </>
            )
          )}
        </div>
      </div>
    </div>
  );
};

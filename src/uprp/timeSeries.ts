export interface DFAScalePoint {
  scale: number;
  fluctuation: number;
  logScale: number;
  logFluctuation: number;
  fittedLogFluctuation: number;
  segments: number;
}

export interface ScalingExponentResult {
  scaling_exponent: number;
  intercept: number;
  r_squared: number;
  sample_count: number;
  points: DFAScalePoint[];
  centered_cumulative_profile: number[];
  regime_label: string;
}

function linearFit(x: number[], y: number[]): { slope: number; intercept: number; rSquared: number } {
  const n = x.length;
  if (n < 2) {
    return { slope: 0, intercept: y[0] ?? 0, rSquared: 0 };
  }

  let sumX = 0;
  let sumY = 0;
  for (let i = 0; i < n; i++) {
    sumX += x[i];
    sumY += y[i];
  }
  const meanX = sumX / n;
  const meanY = sumY / n;

  let num = 0;
  let denX = 0;
  let denY = 0;
  for (let i = 0; i < n; i++) {
    const dx = x[i] - meanX;
    const dy = y[i] - meanY;
    num += dx * dy;
    denX += dx * dx;
    denY += dy * dy;
  }

  const slope = denX === 0 ? 0 : num / denX;
  const intercept = meanY - slope * meanX;
  const corr = denX === 0 || denY === 0 ? 0 : num / Math.sqrt(denX * denY);

  return {
    slope,
    intercept,
    rSquared: corr * corr,
  };
}

export function classifyScalingRegime(alpha: number): string {
  if (alpha < 0.42) return 'Anti-persistent (α < 0.5)';
  if (alpha <= 0.62) return 'Uncorrelated White Noise (α ≈ 0.5)';
  if (alpha <= 0.92) return 'Long-Range Persistent (0.5 < α < 1.0)';
  if (alpha <= 1.15) return '1/f Pink Noise Criticality (α ≈ 1.0)';
  if (alpha <= 1.38) return 'Non-Stationary Persistent (1.0 < α < 1.5)';
  return 'Brownian Random Walk (α ≥ 1.5)';
}

/**
 * TypeScript port of uprp.analysis.time_series.calculate_scaling_exponent
 * Calculates power-law scaling exponent of fluctuation using Detrended Fluctuation Analysis (DFA).
 */
export function calculateScalingExponent(data: number[]): ScalingExponentResult {
  if (data.length < 10) {
    throw new Error('Insufficient data points for robust statistical scaling analysis.');
  }

  const N = data.length;
  const mean = data.reduce((acc, val) => acc + val, 0) / N;

  // Cumulative sum of centered series
  const y: number[] = new Array(N);
  let running = 0;
  for (let i = 0; i < N; i++) {
    running += data[i] - mean;
    y[i] = running;
  }

  // Log-spaced scales matching np.logspace(1, np.log10(N // 4), num=10, dtype=int)
  const maxScale = Math.max(2, Math.floor(N / 4));
  const startExp = 1;
  const endExp = Math.log10(maxScale);
  const rawScales: number[] = [];

  for (let i = 0; i < 10; i++) {
    const t = i / 9;
    const exp = startExp + t * (endExp - startExp);
    const val = Math.floor(Math.pow(10, exp));
    if (val >= 2 && val <= N) {
      rawScales.push(val);
    }
  }

  const scales = Array.from(new Set(rawScales)).sort((a, b) => a - b);
  if (scales.length < 2) {
    throw new Error('Insufficient distinct scales for log-log regression.');
  }

  const validScales: number[] = [];
  const fluctuations: number[] = [];
  const segmentCounts: number[] = [];

  for (const s of scales) {
    const segments = Math.floor(N / s);
    if (segments < 1) continue;

    const xCoords: number[] = new Array(s);
    for (let k = 0; k < s; k++) xCoords[k] = k;

    let sumRms = 0;
    for (let i = 0; i < segments; i++) {
      const segment = y.slice(i * s, (i + 1) * s);
      const { slope, intercept } = linearFit(xCoords, segment);

      let sqErr = 0;
      for (let k = 0; k < s; k++) {
        const diff = segment[k] - (slope * k + intercept);
        sqErr += diff * diff;
      }
      sumRms += Math.sqrt(sqErr / s);
    }

    const avgRms = sumRms / segments;
    if (avgRms > 0) {
      validScales.push(s);
      fluctuations.push(avgRms);
      segmentCounts.push(segments);
    }
  }

  if (validScales.length < 2) {
    throw new Error('Degenerate zero-variance signal cannot produce a power-law slope.');
  }

  const logScales = validScales.map((s) => Math.log(s));
  const logFluct = fluctuations.map((f) => Math.log(f));
  const { slope: exponent, intercept, rSquared } = linearFit(logScales, logFluct);

  const points: DFAScalePoint[] = validScales.map((scale, idx) => ({
    scale,
    fluctuation: fluctuations[idx],
    logScale: logScales[idx],
    logFluctuation: logFluct[idx],
    fittedLogFluctuation: exponent * logScales[idx] + intercept,
    segments: segmentCounts[idx],
  }));

  return {
    scaling_exponent: exponent,
    intercept,
    r_squared: rSquared,
    sample_count: N,
    points,
    centered_cumulative_profile: y,
    regime_label: classifyScalingRegime(exponent),
  };
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createNormalSampler(seed: number): () => number {
  const rand = mulberry32(seed);
  return () => {
    const u1 = Math.max(1e-12, rand());
    const u2 = rand();
    return Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
  };
}

export type SignalPresetKey =
  | 'white_noise'
  | 'pink_noise'
  | 'brownian_walk'
  | 'anti_persistent'
  | 'kuramoto_sync';

export interface SignalPreset {
  key: SignalPresetKey;
  label: string;
  description: string;
  expectedAlpha: string;
  defaultLength: number;
  generate: (length: number, seed: number) => number[];
}

export const SIGNAL_PRESETS: SignalPreset[] = [
  {
    key: 'white_noise',
    label: 'Uncorrelated White Noise',
    description: 'Independent Gaussian variates matching tests/test_analysis.py (seed 42, N=100).',
    expectedAlpha: 'α ≈ 0.50',
    defaultLength: 100,
    generate: (length, seed) => {
      const normal = createNormalSampler(seed);
      return Array.from({ length }, () => Number(normal().toFixed(4)));
    },
  },
  {
    key: 'pink_noise',
    label: '1/f Pink Criticality',
    description: 'Voss-McCartney multi-octave summation producing scale-invariant 1/f fluctuations.',
    expectedAlpha: 'α ≈ 1.00',
    defaultLength: 256,
    generate: (length, seed) => {
      const rand = mulberry32(seed);
      const rows = 8;
      const running = new Array(rows).fill(0).map(() => rand() - 0.5);
      const out: number[] = [];
      for (let i = 0; i < length; i++) {
        for (let r = 0; r < rows; r++) {
          if ((i & ((1 << r) - 1)) === 0) {
            running[r] = rand() - 0.5;
          }
        }
        const sum = running.reduce((a, b) => a + b, 0) + (rand() - 0.5);
        out.push(Number(sum.toFixed(4)));
      }
      return out;
    },
  },
  {
    key: 'brownian_walk',
    label: 'Brownian Motion (Integrated Noise)',
    description: 'Cumulative random walk displaying strong non-stationary diffusion scaling.',
    expectedAlpha: 'α ≈ 1.50',
    defaultLength: 256,
    generate: (length, seed) => {
      const normal = createNormalSampler(seed);
      let pos = 0;
      const out: number[] = [];
      for (let i = 0; i < length; i++) {
        pos += normal();
        out.push(Number(pos.toFixed(4)));
      }
      return out;
    },
  },
  {
    key: 'anti_persistent',
    label: 'Anti-Persistent Mean-Reverting',
    description: 'First-difference of Gaussian noise exhibiting negative lag-1 autocorrelation.',
    expectedAlpha: 'α < 0.40',
    defaultLength: 256,
    generate: (length, seed) => {
      const normal = createNormalSampler(seed);
      let prev = normal();
      const out: number[] = [];
      for (let i = 0; i < length; i++) {
        const next = normal();
        out.push(Number((next - prev).toFixed(4)));
        prev = next;
      }
      return out;
    },
  },
  {
    key: 'kuramoto_sync',
    label: 'Coupled Oscillator Order Parameter',
    description: 'Synthetic Kuramoto synchronization envelope with stochastic phase perturbations.',
    expectedAlpha: 'α ≈ 0.85–1.20',
    defaultLength: 256,
    generate: (length, seed) => {
      const normal = createNormalSampler(seed);
      let state = 0.2;
      const out: number[] = [];
      for (let i = 0; i < length; i++) {
        const drive = 0.14 * Math.sin((2 * Math.PI * i) / 48);
        state = 0.82 * state + drive + 0.35 * normal();
        out.push(Number(state.toFixed(4)));
      }
      return out;
    },
  },
];

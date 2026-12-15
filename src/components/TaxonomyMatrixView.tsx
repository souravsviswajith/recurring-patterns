import React, { useMemo, useState } from 'react';
import {
  ClassificationCategory,
  EvidenceRecord,
  PatternClassificationProfile,
  PatternRecord,
  TaxonomyType,
  validateClassificationCategory,
} from '../uprp/types';

interface TaxonomyMatrixViewProps {
  patterns: PatternRecord[];
  evidence: EvidenceRecord[];
  classifications: PatternClassificationProfile[];
  onAddCategory: (patternId: string, category: ClassificationCategory) => void;
}

const TAXONOMY_TYPES: TaxonomyType[] = [
  'geometric',
  'topological',
  'statistical',
  'temporal',
  'spatial',
  'dynamical',
  'mechanism',
];

export const TaxonomyMatrixView: React.FC<TaxonomyMatrixViewProps> = ({
  patterns,
  evidence,
  classifications,
  onAddCategory,
}) => {
  const [selectedPatternId, setSelectedPatternId] = useState(patterns[0]?.id ?? 'UPRP-001');
  const [taxonomyType, setTaxonomyType] = useState<TaxonomyType>('dynamical');
  const [categoryName, setCategoryName] = useState('');
  const [confidenceScore, setConfidenceScore] = useState(0.9);
  const [evidenceRefId, setEvidenceRefId] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  const selectedProfile = useMemo(
    () =>
      classifications.find((c) => c.pattern_id === selectedPatternId) ?? {
        pattern_id: selectedPatternId,
        categories: [],
      },
    [classifications, selectedPatternId]
  );

  // Spider / Radar Chart Coordinates for 7 Taxonomy Dimensions
  const radar = useMemo(() => {
    const cx = 170;
    const cy = 155;
    const maxR = 102;
    const axes = TAXONOMY_TYPES.map((type, idx) => {
      const angle = (idx / TAXONOMY_TYPES.length) * 2 * Math.PI - Math.PI / 2;
      const matches = selectedProfile.categories.filter((c) => c.taxonomy_type === type);
      const score =
        matches.length > 0 ? Math.max(...matches.map((m) => m.confidence_score)) : 0;
      return {
        type,
        score,
        angle,
        axisX: cx + maxR * Math.cos(angle),
        axisY: cy + maxR * Math.sin(angle),
        labelX: cx + (maxR + 22) * Math.cos(angle),
        labelY: cy + (maxR + 22) * Math.sin(angle),
        valX: cx + maxR * score * Math.cos(angle),
        valY: cy + maxR * score * Math.sin(angle),
      };
    });

    const ringPolygons = [0.25, 0.5, 0.75, 1.0].map((frac) =>
      TAXONOMY_TYPES.map((_, idx) => {
        const angle = (idx / TAXONOMY_TYPES.length) * 2 * Math.PI - Math.PI / 2;
        return `${(cx + maxR * frac * Math.cos(angle)).toFixed(1)},${(
          cy +
          maxR * frac * Math.sin(angle)
        ).toFixed(1)}`;
      }).join(' ')
    );

    const dataPolygon = axes
      .map((a) => `${a.valX.toFixed(1)},${a.valY.toFixed(1)}`)
      .join(' ');

    return { cx, cy, axes, ringPolygons, dataPolygon };
  }, [selectedProfile]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const valid = validateClassificationCategory({
        taxonomy_type: taxonomyType,
        category_name: categoryName.trim(),
        confidence_score: Number(confidenceScore),
        evidence_reference_ids: evidenceRefId ? [evidenceRefId] : [],
        notes: notes.trim() || undefined,
      });
      onAddCategory(selectedPatternId, valid);
      setCategoryName('');
      setNotes('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid classification category');
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 pb-5">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 text-balance">
          Multi-Taxonomy Classification Matrix
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-slate-600">
          Maps each UPRP pattern across seven orthogonal classification axes with evidence-linked
          confidence scores.
        </p>
      </div>

      {/* Cross-Pattern Matrix Table */}
      <section className="rounded-lg border border-slate-200 bg-white overflow-hidden">
        <div className="border-b border-slate-200 px-5 py-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">
            Pattern × Taxonomy Coverage Matrix
          </h2>
          <span className="text-xs font-mono text-slate-500">Click row to calibrate profile</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
              <tr>
                <th className="px-4 py-2.5 font-medium">Pattern</th>
                {TAXONOMY_TYPES.map((t) => (
                  <th key={t} className="px-3 py-2.5 font-mono font-medium capitalize">
                    {t}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {patterns.map((p) => {
                const prof = classifications.find((c) => c.pattern_id === p.id);
                const isSelected = p.id === selectedPatternId;
                return (
                  <tr
                    key={p.id}
                    onClick={() => setSelectedPatternId(p.id)}
                    className={`cursor-pointer transition-colors ${
                      isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                    }`}
                  >
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      <span className="font-mono font-semibold text-blue-700">{p.id}</span>
                      <span className="ml-2 font-medium text-slate-900">{p.name}</span>
                    </td>
                    {TAXONOMY_TYPES.map((t) => {
                      const matches =
                        prof?.categories.filter((c) => c.taxonomy_type === t) ?? [];
                      return (
                        <td key={t} className="px-3 py-2.5 font-mono tabular-nums">
                          {matches.length > 0 ? (
                            <span className="text-slate-900 font-medium">
                              {Math.max(...matches.map((m) => m.confidence_score)).toFixed(2)}
                            </span>
                          ) : (
                            <span className="text-slate-300">—</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* Radar Plot */}
        <section className="rounded-lg border border-slate-200 bg-white p-5 lg:col-span-5">
          <div className="flex items-center justify-between pb-2">
            <h3 className="text-sm font-semibold text-slate-900">
              Taxonomy Signature: <span className="font-mono text-blue-700">{selectedPatternId}</span>
            </h3>
          </div>
          <svg viewBox="0 0 340 310" className="w-full h-auto max-h-80">
            {radar.ringPolygons.map((pts, idx) => (
              <polygon
                key={idx}
                points={pts}
                fill="none"
                stroke="#CBD5E1"
                strokeWidth="1"
              />
            ))}
            {radar.axes.map((a) => (
              <g key={a.type}>
                <line
                  x1={radar.cx}
                  y1={radar.cy}
                  x2={a.axisX}
                  y2={a.axisY}
                  stroke="#E2E8F0"
                  strokeWidth="1"
                />
                <text
                  x={a.labelX}
                  y={a.labelY + 3}
                  textAnchor="middle"
                  className="fill-slate-600 font-mono text-[9px] uppercase"
                >
                  {a.type}
                </text>
              </g>
            ))}
            <polygon
              points={radar.dataPolygon}
              fill="rgba(6, 182, 212, 0.2)"
              stroke="#0891B2"
              strokeWidth="2"
            />
            {radar.axes.map(
              (a) =>
                a.score > 0 && (
                  <circle
                    key={`pt-${a.type}`}
                    cx={a.valX}
                    cy={a.valY}
                    r="3.5"
                    fill="#0891B2"
                  />
                )
            )}
          </svg>
        </section>

        {/* Active Classifications & Assign Form */}
        <section className="rounded-lg border border-slate-200 bg-white p-5 lg:col-span-7 space-y-5">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Assigned Categories ({selectedProfile.categories.length})
            </h3>
            <div className="mt-3 divide-y divide-slate-100">
              {selectedProfile.categories.length === 0 ? (
                <p className="py-3 text-xs text-slate-500">No categories assigned to this pattern.</p>
              ) : (
                selectedProfile.categories.map((cat, idx) => (
                  <div key={idx} className="py-3">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div>
                        <span className="font-mono uppercase text-slate-500">
                          {cat.taxonomy_type}
                        </span>
                        <span className="mx-2 text-slate-300">·</span>
                        <span className="font-semibold text-slate-900">{cat.category_name}</span>
                      </div>
                      <span className="font-mono tabular-nums font-semibold text-cyan-700">
                        {cat.confidence_score.toFixed(2)}
                      </span>
                    </div>
                    {(cat.notes || cat.evidence_reference_ids.length > 0) && (
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                        {cat.evidence_reference_ids.length > 0 && (
                          <span className="font-mono">
                            Refs: {cat.evidence_reference_ids.join(', ')}
                          </span>
                        )}
                        {cat.notes && (
                          <>
                            {cat.evidence_reference_ids.length > 0 && <span>·</span>}
                            <span>{cat.notes}</span>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>

          <form onSubmit={handleSubmit} className="border-t border-slate-100 pt-4 space-y-3">
            <h4 className="text-xs font-semibold tracking-wider uppercase text-slate-500">
              Assign Classification Category
            </h4>
            {error && (
              <p className="rounded border border-rose-200 bg-rose-50 px-3 py-2 font-mono text-xs text-rose-800">
                {error}
              </p>
            )}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <select
                value={taxonomyType}
                onChange={(e) => setTaxonomyType(e.target.value as TaxonomyType)}
                className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900"
              >
                {TAXONOMY_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                value={categoryName}
                onChange={(e) => setCategoryName(e.target.value)}
                placeholder="Category (e.g. Scale-Free)"
                className="rounded-md border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900"
              />
              <input
                type="number"
                step="0.01"
                min="0"
                max="1"
                required
                value={confidenceScore}
                onChange={(e) => setConfidenceScore(Number(e.target.value))}
                className="rounded-md border border-slate-300 px-2.5 py-1.5 font-mono text-xs tabular-nums text-slate-900"
              />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <select
                value={evidenceRefId}
                onChange={(e) => setEvidenceRefId(e.target.value)}
                className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900"
              >
                <option value="">Optional evidence ref...</option>
                {evidence.map((ev) => (
                  <option key={ev.evidence_id} value={ev.evidence_id}>
                    {ev.evidence_id} ({ev.pattern_id})
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Notes (optional)"
                className="rounded-md border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900 sm:col-span-2"
              />
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                className="rounded-md bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 cursor-pointer"
              >
                Add Classification
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
};

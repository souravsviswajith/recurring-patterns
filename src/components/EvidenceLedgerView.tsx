import React, { useMemo, useState } from 'react';
import { Plus, ExternalLink } from 'lucide-react';
import {
  EvidenceRecord,
  PatternRecord,
  validateEvidenceRecord,
  VerificationStatus,
} from '../uprp/types';

interface EvidenceLedgerViewProps {
  evidence: EvidenceRecord[];
  patterns: PatternRecord[];
  onAddEvidence: (record: EvidenceRecord) => void;
  onUpdateStatus: (evidenceId: string, status: VerificationStatus) => void;
}

export const EvidenceLedgerView: React.FC<EvidenceLedgerViewProps> = ({
  evidence,
  patterns,
  onAddEvidence,
  onUpdateStatus,
}) => {
  const [patternFilter, setPatternFilter] = useState<string>('All');
  const [showForm, setShowForm] = useState(false);

  const [evidenceId, setEvidenceId] = useState(`EV-00${evidence.length + 1}`);
  const [patternId, setPatternId] = useState(patterns[0]?.id ?? 'UPRP-001');
  const [title, setTitle] = useState('');
  const [authors, setAuthors] = useState('');
  const [journal, setJournal] = useState('');
  const [year, setYear] = useState(2024);
  const [doi, setDoi] = useState('');
  const [methodology, setMethodology] = useState('');
  const [confidence, setConfidence] = useState(0.85);
  const [uncertainty, setUncertainty] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return patternFilter === 'All'
      ? evidence
      : evidence.filter((e) => e.pattern_id === patternFilter);
  }, [evidence, patternFilter]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    try {
      const record = validateEvidenceRecord({
        evidence_id: evidenceId.trim(),
        pattern_id: patternId,
        source: {
          title: title.trim(),
          authors: authors
            .split(',')
            .map((a) => a.trim())
            .filter(Boolean),
          journal: journal.trim() || undefined,
          year: Number(year),
          doi: doi.trim() || undefined,
        },
        methodology: methodology.trim() || 'Empirical comparative review',
        confidence_level: Number(confidence),
        uncertainty_description: uncertainty.trim() || undefined,
        verification_status: 'unverified',
      });
      onAddEvidence(record);
      setShowForm(false);
      setTitle('');
      setAuthors('');
      setJournal('');
      setDoi('');
      setMethodology('');
      setUncertainty('');
      setEvidenceId(`EV-00${evidence.length + 2}`);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Invalid evidence record');
    }
  };

  const statusMeta = (status: VerificationStatus) => {
    if (status === 'verified') return { label: '● Verified', cls: 'text-emerald-700' };
    if (status === 'preliminary') return { label: '▲ Preliminary', cls: 'text-amber-700' };
    return { label: '○ Unverified', cls: 'text-slate-500' };
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 text-balance">
            Empirical Evidence Ledger
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-600">
            Peer-reviewed publications, methodology provenance, confidence bounds, and documented
            limitations linked to UPRP pattern records.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-800 hover:bg-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          {showForm ? 'Close Form' : 'Log Evidence'}
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="rounded-lg border border-slate-200 bg-white p-5 space-y-4"
        >
          <h2 className="text-sm font-semibold text-slate-900">New EvidenceRecord</h2>
          {formError && (
            <p className="rounded border border-rose-200 bg-rose-50 px-3 py-2 font-mono text-xs text-rose-800">
              {formError}
            </p>
          )}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-slate-700">Evidence ID</label>
              <input
                type="text"
                required
                value={evidenceId}
                onChange={(e) => setEvidenceId(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-1.5 font-mono text-xs text-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Target Pattern</label>
              <select
                value={patternId}
                onChange={(e) => setPatternId(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900"
              >
                {patterns.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.id} · {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Confidence (0.0 – 1.0)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                max="1"
                required
                value={confidence}
                onChange={(e) => setConfidence(Number(e.target.value))}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-1.5 font-mono text-xs tabular-nums text-slate-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">Publication Title</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Synchronization of Coupled Oscillators"
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-1.5 text-xs text-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Authors (comma-separated)
              </label>
              <input
                type="text"
                required
                value={authors}
                onChange={(e) => setAuthors(e.target.value)}
                placeholder="e.g. Y. Kuramoto, S. H. Strogatz"
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-1.5 text-xs text-slate-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-slate-700">Journal</label>
              <input
                type="text"
                value={journal}
                onChange={(e) => setJournal(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-1.5 text-xs text-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Year</label>
              <input
                type="number"
                required
                value={year}
                onChange={(e) => setYear(Number(e.target.value))}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-1.5 font-mono text-xs tabular-nums text-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">DOI</label>
              <input
                type="text"
                value={doi}
                onChange={(e) => setDoi(e.target.value)}
                placeholder="10.1038/..."
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-1.5 font-mono text-xs text-slate-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">Methodology</label>
              <input
                type="text"
                required
                value={methodology}
                onChange={(e) => setMethodology(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-1.5 text-xs text-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Uncertainty / Limitations
              </label>
              <input
                type="text"
                value={uncertainty}
                onChange={(e) => setUncertainty(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-1.5 text-xs text-slate-900"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-md border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-md bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 cursor-pointer"
            >
              Save Record
            </button>
          </div>
        </form>
      )}

      {/* Pattern Filter Bar */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => setPatternFilter('All')}
          className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            patternFilter === 'All'
              ? 'bg-slate-900 text-white'
              : 'border border-slate-200 bg-white text-slate-600 hover:text-slate-900'
          }`}
        >
          All Patterns ({evidence.length})
        </button>
        {patterns.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setPatternFilter(p.id)}
            className={`rounded-md px-3 py-1.5 font-mono text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              patternFilter === p.id
                ? 'bg-slate-900 text-white'
                : 'border border-slate-200 bg-white text-slate-600 hover:text-slate-900'
            }`}
          >
            {p.id}
          </button>
        ))}
      </div>

      {/* Evidence Cards */}
      <div className="space-y-4">
        {filtered.map((item) => {
          const status = statusMeta(item.verification_status);
          const linkedPattern = patterns.find((p) => p.id === item.pattern_id);
          return (
            <article
              key={item.evidence_id}
              className="rounded-lg border border-slate-200 bg-white p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-2 font-mono text-slate-500">
                  <span className="font-semibold text-slate-900">{item.evidence_id}</span>
                  <span>·</span>
                  <span className="text-blue-700">{item.pattern_id}</span>
                  {linkedPattern && (
                    <>
                      <span>·</span>
                      <span className="font-sans text-slate-600">{linkedPattern.name}</span>
                    </>
                  )}
                  <span>·</span>
                  <span className={`font-semibold ${status.cls}`}>{status.label}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono text-xs tabular-nums text-slate-700">
                    Confidence:{' '}
                    <strong className="text-slate-900">
                      {item.confidence_level.toFixed(2)}
                    </strong>
                  </span>
                  <select
                    aria-label={`Verification status for ${item.evidence_id}`}
                    value={item.verification_status}
                    onChange={(e) =>
                      onUpdateStatus(item.evidence_id, e.target.value as VerificationStatus)
                    }
                    className="rounded border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] text-slate-700 cursor-pointer"
                  >
                    <option value="verified">verified</option>
                    <option value="preliminary">preliminary</option>
                    <option value="unverified">unverified</option>
                  </select>
                </div>
              </div>

              <h2 className="mt-2 text-base font-semibold text-slate-900">{item.source.title}</h2>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                <span>{item.source.authors.join(', ')}</span>
                {item.source.journal && (
                  <>
                    <span className="text-slate-300">·</span>
                    <span className="italic">{item.source.journal}</span>
                  </>
                )}
                <span className="text-slate-300">·</span>
                <span className="font-mono tabular-nums">{item.source.year}</span>
                {item.source.doi && (
                  <>
                    <span className="text-slate-300">·</span>
                    <a
                      href={`https://doi.org/${item.source.doi}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-mono text-blue-700 hover:underline"
                    >
                      doi:{item.source.doi}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </>
                )}
              </div>

              <div className="mt-4 grid grid-cols-1 gap-4 border-t border-slate-100 pt-3 text-xs sm:grid-cols-2">
                <div>
                  <span className="font-semibold text-slate-700">Methodology: </span>
                  <span className="text-slate-600">{item.methodology}</span>
                </div>
                <div>
                  <span className="font-semibold text-slate-700">Uncertainty &amp; Scope: </span>
                  <span className="text-slate-600">
                    {item.uncertainty_description || item.limitations || 'Not specified'}
                  </span>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};

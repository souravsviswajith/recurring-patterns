import React, { useMemo, useState } from 'react';
import { Search, ArrowRight, GitBranch } from 'lucide-react';
import {
  EvidenceRecord,
  PatternClassificationProfile,
  PatternRecord,
  RelationType,
} from '../uprp/types';

interface PatternRegistryViewProps {
  patterns: PatternRecord[];
  evidence: EvidenceRecord[];
  classifications: PatternClassificationProfile[];
  selectedPatternId: string;
  onSelectPattern: (id: string) => void;
  onAddRelation: (
    sourceId: string,
    targetId: string,
    relationType: RelationType,
    description: string
  ) => void;
}

export const PatternRegistryView: React.FC<PatternRegistryViewProps> = ({
  patterns,
  evidence,
  classifications,
  selectedPatternId,
  onSelectPattern,
  onAddRelation,
}) => {
  const [query, setQuery] = useState('');
  const [domainFilter, setDomainFilter] = useState<string>('All');
  const [targetId, setTargetId] = useState<string>('');
  const [relationType, setRelationType] = useState<RelationType>('similarity');
  const [relationDesc, setRelationDesc] = useState<string>('');

  const allDomains = useMemo(() => {
    const set = new Set<string>();
    patterns.forEach((p) => p.domain_classifications.forEach((d) => set.add(d)));
    return ['All', ...Array.from(set).sort()];
  }, [patterns]);

  const filteredPatterns = useMemo(() => {
    return patterns.filter((p) => {
      const matchesDomain =
        domainFilter === 'All' || p.domain_classifications.includes(domainFilter);
      const q = query.trim().toLowerCase();
      const matchesQuery =
        !q ||
        p.id.toLowerCase().includes(q) ||
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q);
      return matchesDomain && matchesQuery;
    });
  }, [patterns, domainFilter, query]);

  const activePattern =
    patterns.find((p) => p.id === selectedPatternId) ?? patterns[0] ?? null;

  const activeEvidence = useMemo(
    () => (activePattern ? evidence.filter((e) => e.pattern_id === activePattern.id) : []),
    [evidence, activePattern]
  );

  const activeProfile = useMemo(
    () =>
      activePattern
        ? classifications.find((c) => c.pattern_id === activePattern.id) ?? null
        : null,
    [classifications, activePattern]
  );

  // Circular layout for SVG Relationship Network Graph
  const graphNodes = useMemo(() => {
    const cx = 220;
    const cy = 140;
    const r = 92;
    return patterns.map((p, idx) => {
      const angle = (idx / Math.max(1, patterns.length)) * 2 * Math.PI - Math.PI / 2;
      return {
        id: p.id,
        name: p.name,
        x: cx + r * Math.cos(angle),
        y: cy + r * Math.sin(angle),
      };
    });
  }, [patterns]);

  const nodeLookup = useMemo(() => {
    const map = new Map<string, { x: number; y: number; name: string }>();
    graphNodes.forEach((n) => map.set(n.id, n));
    return map;
  }, [graphNodes]);

  const handleLinkSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePattern || !targetId || targetId === activePattern.id) return;
    onAddRelation(activePattern.id, targetId, relationType, relationDesc.trim());
    setRelationDesc('');
    setTargetId('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 text-balance">
            Universal Pattern Registry
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-600">
            Canonical <span className="font-mono text-slate-800">UPRP-*</span> pattern catalog,
            cross-domain classifications, and structural equivalence graph.
          </p>
        </div>

        <div className="relative w-full md:w-72 shrink-0">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by UPRP ID or name..."
            className="w-full rounded-md border border-slate-300 bg-white py-2 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
          />
        </div>
      </div>

      {/* Domain Filter Segmented Bar */}
      <div className="flex flex-wrap items-center gap-1.5">
        {allDomains.map((domain) => {
          const active = domainFilter === domain;
          return (
            <button
              key={domain}
              type="button"
              onClick={() => setDomainFilter(domain)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-slate-900 text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              {domain}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* Pattern Index List */}
        <div className="space-y-3 lg:col-span-5">
          {filteredPatterns.length === 0 ? (
            <div className="rounded-lg border border-slate-200 bg-white p-6 text-center text-sm text-slate-500">
              No patterns match your filter criteria.
            </div>
          ) : (
            filteredPatterns.map((pattern) => {
              const selected = activePattern?.id === pattern.id;
              const evCount = evidence.filter((e) => e.pattern_id === pattern.id).length;
              return (
                <button
                  key={pattern.id}
                  type="button"
                  onClick={() => onSelectPattern(pattern.id)}
                  className={`w-full rounded-lg border p-4 text-left transition-colors cursor-pointer ${
                    selected
                      ? 'border-blue-600 bg-white ring-1 ring-blue-600/20'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs font-mono text-slate-500">
                    <span className="font-semibold text-blue-700">{pattern.id}</span>
                    <span>
                      v{pattern.version} · {evCount} evidence
                    </span>
                  </div>
                  <h2 className="mt-1.5 text-base font-semibold text-slate-900">
                    {pattern.name}
                  </h2>
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600">
                    {pattern.description}
                  </p>
                  <div className="mt-2.5 text-[11px] text-slate-500">
                    {pattern.domain_classifications.join(' · ')}
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Pattern Inspector & Network Graph */}
        <div className="space-y-6 lg:col-span-7">
          {activePattern && (
            <>
              <section className="rounded-lg border border-slate-200 bg-white p-6">
                <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-500">
                  <span className="font-semibold text-blue-700">{activePattern.id}</span>
                  <span>·</span>
                  <span>v{activePattern.version}</span>
                  <span>·</span>
                  <span>{activePattern.domain_classifications.join(' / ')}</span>
                </div>
                <h2 className="mt-2 text-xl font-semibold text-slate-900">
                  {activePattern.name}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-700">
                  {activePattern.description}
                </p>

                {/* Relationships List */}
                <div className="mt-6 border-t border-slate-100 pt-5">
                  <h3 className="text-xs font-semibold tracking-wider uppercase text-slate-500">
                    Cross-Pattern Relationships ({activePattern.relationships.length})
                  </h3>
                  {activePattern.relationships.length === 0 ? (
                    <p className="mt-2 text-xs text-slate-500">
                      No relational edges recorded yet.
                    </p>
                  ) : (
                    <div className="mt-3 divide-y divide-slate-100">
                      {activePattern.relationships.map((rel, i) => {
                        const target = patterns.find((p) => p.id === rel.target_pattern_id);
                        return (
                          <div
                            key={`${rel.target_pattern_id}-${i}`}
                            className="flex flex-col gap-1 py-2.5 sm:flex-row sm:items-center sm:justify-between"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 text-xs">
                                <span className="font-mono font-medium text-slate-700">
                                  {rel.relation_type}
                                </span>
                                <ArrowRight className="h-3 w-3 text-slate-400" />
                                <button
                                  type="button"
                                  onClick={() => onSelectPattern(rel.target_pattern_id)}
                                  className="font-mono font-semibold text-blue-700 hover:underline cursor-pointer"
                                >
                                  {rel.target_pattern_id}
                                </button>
                                {target && (
                                  <span className="text-slate-600 truncate">({target.name})</span>
                                )}
                              </div>
                              {rel.description && (
                                <p className="mt-0.5 text-xs text-slate-500">{rel.description}</p>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Add Relationship Form */}
                  {patterns.length > 1 && (
                    <form
                      onSubmit={handleLinkSubmit}
                      className="mt-4 grid grid-cols-1 gap-2 border-t border-slate-100 pt-4 sm:grid-cols-12"
                    >
                      <select
                        value={targetId}
                        onChange={(e) => setTargetId(e.target.value)}
                        aria-label="Target pattern"
                        className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 sm:col-span-4"
                      >
                        <option value="">Link to pattern...</option>
                        {patterns
                          .filter((p) => p.id !== activePattern.id)
                          .map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.id} · {p.name}
                            </option>
                          ))}
                      </select>
                      <select
                        value={relationType}
                        onChange={(e) => setRelationType(e.target.value as RelationType)}
                        aria-label="Relation type"
                        className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 sm:col-span-3"
                      >
                        <option value="similarity">similarity</option>
                        <option value="equivalence">equivalence</option>
                        <option value="hierarchical">hierarchical</option>
                        <option value="identity">identity</option>
                      </select>
                      <input
                        type="text"
                        value={relationDesc}
                        onChange={(e) => setRelationDesc(e.target.value)}
                        placeholder="Relation note (optional)"
                        className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 sm:col-span-3"
                      />
                      <button
                        type="submit"
                        disabled={!targetId}
                        className="rounded-md bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-40 sm:col-span-2 whitespace-nowrap cursor-pointer"
                      >
                        Add Edge
                      </button>
                    </form>
                  )}
                </div>

                {/* Linked Classification & Evidence Summary */}
                <div className="mt-6 grid grid-cols-1 gap-4 border-t border-slate-100 pt-5 sm:grid-cols-2">
                  <div>
                    <h4 className="text-xs font-semibold tracking-wider uppercase text-slate-500">
                      Classification Dimensions
                    </h4>
                    {activeProfile && activeProfile.categories.length > 0 ? (
                      <ul className="mt-2 space-y-1.5 text-xs">
                        {activeProfile.categories.map((cat, idx) => (
                          <li key={idx} className="flex items-center justify-between text-slate-700">
                            <span>
                              <span className="font-mono text-slate-500">{cat.taxonomy_type}</span>
                              {' · '}
                              <span className="font-medium text-slate-900">{cat.category_name}</span>
                            </span>
                            <span className="font-mono tabular-nums text-slate-500">
                              {(cat.confidence_score * 100).toFixed(0)}%
                            </span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-2 text-xs text-slate-500">No classifications assigned.</p>
                    )}
                  </div>

                  <div>
                    <h4 className="text-xs font-semibold tracking-wider uppercase text-slate-500">
                      Supporting Evidence ({activeEvidence.length})
                    </h4>
                    {activeEvidence.length > 0 ? (
                      <ul className="mt-2 space-y-1.5 text-xs">
                        {activeEvidence.map((ev) => (
                          <li key={ev.evidence_id} className="text-slate-700">
                            <span className="font-mono font-medium text-slate-900">
                              {ev.evidence_id}
                            </span>
                            {' · '}
                            <span>{ev.source.authors[0]}</span>
                            {' ('}
                            <span className="font-mono tabular-nums">{ev.source.year}</span>
                            {') · '}
                            <span className="font-mono tabular-nums text-blue-700">
                              {ev.confidence_level.toFixed(2)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-2 text-xs text-slate-500">No linked publications yet.</p>
                    )}
                  </div>
                </div>
              </section>

              {/* Pattern Relationship Topology Graph */}
              <section className="rounded-lg border border-slate-200 bg-white p-5">
                <div className="flex items-center justify-between pb-2">
                  <div className="flex items-center gap-2">
                    <GitBranch className="h-4 w-4 text-slate-500" />
                    <h3 className="text-sm font-semibold text-slate-900">
                      Pattern Relationship Network
                    </h3>
                  </div>
                  <span className="text-xs font-mono text-slate-400">
                    Click node to inspect
                  </span>
                </div>
                <svg viewBox="0 0 440 280" className="w-full h-auto max-h-72">
                  {/* Edges */}
                  {patterns.flatMap((src) =>
                    src.relationships.map((rel, idx) => {
                      const a = nodeLookup.get(src.id);
                      const b = nodeLookup.get(rel.target_pattern_id);
                      if (!a || !b) return null;
                      const isHighlighted =
                        src.id === activePattern.id ||
                        rel.target_pattern_id === activePattern.id;
                      const midX = (a.x + b.x) / 2;
                      const midY = (a.y + b.y) / 2;
                      return (
                        <g key={`${src.id}-${rel.target_pattern_id}-${idx}`}>
                          <line
                            x1={a.x}
                            y1={a.y}
                            x2={b.x}
                            y2={b.y}
                            stroke={isHighlighted ? '#2563EB' : '#CBD5E1'}
                            strokeWidth={isHighlighted ? 2 : 1}
                            strokeDasharray={rel.relation_type === 'similarity' ? '4 3' : undefined}
                          />
                          {isHighlighted && (
                            <text
                              x={midX}
                              y={midY - 4}
                              textAnchor="middle"
                              className="fill-blue-700 font-mono text-[9px]"
                            >
                              {rel.relation_type}
                            </text>
                          )}
                        </g>
                      );
                    })
                  )}

                  {/* Nodes */}
                  {graphNodes.map((node) => {
                    const active = node.id === activePattern.id;
                    return (
                      <g
                        key={node.id}
                        onClick={() => onSelectPattern(node.id)}
                        className="cursor-pointer"
                      >
                        <circle
                          cx={node.x}
                          cy={node.y}
                          r={active ? 22 : 18}
                          fill={active ? '#2563EB' : '#FFFFFF'}
                          stroke={active ? '#1D4ED8' : '#94A3B8'}
                          strokeWidth="1.5"
                        />
                        <text
                          x={node.x}
                          y={node.y + 3}
                          textAnchor="middle"
                          className={`font-mono text-[9px] font-semibold ${
                            active ? 'fill-white' : 'fill-slate-800'
                          }`}
                        >
                          {node.id.replace('UPRP-', '')}
                        </text>
                        <text
                          x={node.x}
                          y={node.y + 34}
                          textAnchor="middle"
                          className="fill-slate-600 text-[10px] font-medium"
                        >
                          {node.name.length > 20 ? `${node.name.slice(0, 18)}…` : node.name}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </section>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

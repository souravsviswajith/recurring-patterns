import React, { useEffect, useState } from 'react';
import { NewPatternModal } from './components/NewPatternModal';
import { PatternRegistryView } from './components/PatternRegistryView';
import { EvidenceLedgerView } from './components/EvidenceLedgerView';
import { TaxonomyMatrixView } from './components/TaxonomyMatrixView';
import { DFAScalingView } from './components/DFAScalingView';
import {
  INITIAL_CLASSIFICATIONS,
  INITIAL_EVIDENCE,
  INITIAL_PATTERNS,
} from './uprp/seedData';
import {
  ClassificationCategory,
  EvidenceRecord,
  PatternClassificationProfile,
  PatternRecord,
  RelationType,
  VerificationStatus,
} from './uprp/types';

type ActiveTab = 'registry' | 'evidence' | 'taxonomy' | 'dfa';

const STORAGE_KEY = 'uprp_workbench_state_v1';

interface PersistedState {
  patterns: PatternRecord[];
  evidence: EvidenceRecord[];
  classifications: PatternClassificationProfile[];
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      if (
        Array.isArray(parsed.patterns) &&
        Array.isArray(parsed.evidence) &&
        Array.isArray(parsed.classifications)
      ) {
        return {
          patterns: parsed.patterns,
          evidence: parsed.evidence,
          classifications: parsed.classifications,
        };
      }
    }
  } catch {
    // Fallback to initial seed data
  }
  return {
    patterns: INITIAL_PATTERNS,
    evidence: INITIAL_EVIDENCE,
    classifications: INITIAL_CLASSIFICATIONS,
  };
}

export const App: React.FC = () => {
  const [state, setState] = useState<PersistedState>(loadInitialState);
  const [activeTab, setActiveTab] = useState<ActiveTab>('registry');
  const [selectedPatternId, setSelectedPatternId] = useState<string>(
    () => state.patterns[0]?.id ?? 'UPRP-001'
  );
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const handleCreatePattern = (record: PatternRecord) => {
    setState((prev) => ({
      ...prev,
      patterns: [...prev.patterns, record],
      classifications: [
        ...prev.classifications,
        { pattern_id: record.id, categories: [] },
      ],
    }));
    setSelectedPatternId(record.id);
    setActiveTab('registry');
  };

  const handleAddRelation = (
    sourceId: string,
    targetId: string,
    relationType: RelationType,
    description: string
  ) => {
    setState((prev) => ({
      ...prev,
      patterns: prev.patterns.map((p) =>
        p.id === sourceId
          ? {
              ...p,
              relationships: [
                ...p.relationships,
                {
                  target_pattern_id: targetId,
                  relation_type: relationType,
                  description: description || undefined,
                },
              ],
            }
          : p
      ),
    }));
  };

  const handleAddEvidence = (record: EvidenceRecord) => {
    setState((prev) => ({
      ...prev,
      evidence: [record, ...prev.evidence],
    }));
  };

  const handleUpdateEvidenceStatus = (
    evidenceId: string,
    status: VerificationStatus
  ) => {
    setState((prev) => ({
      ...prev,
      evidence: prev.evidence.map((ev) =>
        ev.evidence_id === evidenceId
          ? { ...ev, verification_status: status }
          : ev
      ),
    }));
  };

  const handleAddCategory = (
    patternId: string,
    category: ClassificationCategory
  ) => {
    setState((prev) => {
      const exists = prev.classifications.some(
        (c) => c.pattern_id === patternId
      );
      if (!exists) {
        return {
          ...prev,
          classifications: [
            ...prev.classifications,
            { pattern_id: patternId, categories: [category] },
          ],
        };
      }
      return {
        ...prev,
        classifications: prev.classifications.map((c) =>
          c.pattern_id === patternId
            ? { ...c, categories: [...c.categories, category] }
            : c
        ),
      };
    });
  };

  const handleResetSeed = () => {
    localStorage.removeItem(STORAGE_KEY);
    setState({
      patterns: INITIAL_PATTERNS,
      evidence: INITIAL_EVIDENCE,
      classifications: INITIAL_CLASSIFICATIONS,
    });
    setSelectedPatternId(INITIAL_PATTERNS[0].id);
  };

  const navItems: { id: ActiveTab; label: string }[] = [
    { id: 'registry', label: 'Registry' },
    { id: 'evidence', label: 'Evidence' },
    { id: 'taxonomy', label: 'Taxonomy' },
    { id: 'dfa', label: 'DFA Analyzer' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-6 py-3.5">
          {/* Zone 1: Single-line brand wordmark */}
          <a
            href="#registry"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('registry');
            }}
            className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            UPRP Research
          </a>

          {/* Zone 2: 4 concise single-line nav links */}
          <nav
            aria-label="Primary sections"
            className="flex items-center gap-6 overflow-x-auto text-sm font-medium"
          >
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`border-b-2 py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'border-blue-600 text-slate-900'
                      : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="rounded-md bg-blue-600 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-blue-700 whitespace-nowrap shrink-0 cursor-pointer"
            >
              New Pattern
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-6 py-8">
        {activeTab === 'registry' && (
          <PatternRegistryView
            patterns={state.patterns}
            evidence={state.evidence}
            classifications={state.classifications}
            selectedPatternId={selectedPatternId}
            onSelectPattern={setSelectedPatternId}
            onAddRelation={handleAddRelation}
          />
        )}

        {activeTab === 'evidence' && (
          <EvidenceLedgerView
            evidence={state.evidence}
            patterns={state.patterns}
            onAddEvidence={handleAddEvidence}
            onUpdateStatus={handleUpdateEvidenceStatus}
          />
        )}

        {activeTab === 'taxonomy' && (
          <TaxonomyMatrixView
            patterns={state.patterns}
            evidence={state.evidence}
            classifications={state.classifications}
            onAddCategory={handleAddCategory}
          />
        )}

        {activeTab === 'dfa' && <DFAScalingView />}
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-4 text-xs text-slate-500">
          <span>
            Universal Recurring Patterns Platform · {state.patterns.length} patterns ·{' '}
            {state.evidence.length} evidence records
          </span>
          <button
            type="button"
            onClick={handleResetSeed}
            className="text-slate-600 underline hover:text-slate-900 cursor-pointer"
          >
            Reset sample workspace
          </button>
        </div>
      </footer>

      <NewPatternModal
        isOpen={isModalOpen}
        nextSuggestedNumber={state.patterns.length + 1}
        existingIds={state.patterns.map((p) => p.id)}
        onClose={() => setIsModalOpen(false)}
        onCreate={handleCreatePattern}
      />
    </div>
  );
};

export default App;

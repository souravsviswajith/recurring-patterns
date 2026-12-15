import React, { useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import { NewPatternModal } from './components/NewPatternModal';
import { PatternRegistryView } from './components/PatternRegistryView';
import { EvidenceLedgerView } from './components/EvidenceLedgerView';
import { TaxonomyMatrixView } from './components/TaxonomyMatrixView';
import { DFAScalingView } from './components/DFAScalingView';
import { FieldObservationMapView } from './components/FieldObservationMapView';
import { WorkspaceHubView } from './components/WorkspaceHubView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { GoogleSignInButton } from './components/GoogleSignInButton';
import {
  clearAccessToken,
  googleSignIn,
  initAuth,
  isFirebaseConfigured,
  logout,
} from './firebase/client';
import {
  deleteFieldSiteFromFirestore,
  loadUserWorkspaceFromFirestore,
  saveEvidenceToFirestore,
  saveFieldSiteToFirestore,
  savePatternToFirestore,
  syncLocalSeedToFirestore,
  updateClassificationCategoriesInFirestore,
  updateEvidenceStatusInFirestore,
  updatePatternRelationsInFirestore,
} from './firebase/firestoreSync';
import {
  INITIAL_CLASSIFICATIONS,
  INITIAL_EVIDENCE,
  INITIAL_PATTERNS,
} from './uprp/seedData';
import {
  ClassificationCategory,
  EvidenceRecord,
  FieldObservationSite,
  PatternClassificationProfile,
  PatternRecord,
  RelationType,
  VerificationStatus,
} from './uprp/types';

type ActiveTab = 'registry' | 'evidence' | 'dfa' | 'map' | 'workspace';

const STORAGE_KEY = 'uprp_workbench_state_v2';

interface PersistedState {
  patterns: PatternRecord[];
  evidence: EvidenceRecord[];
  classifications: PatternClassificationProfile[];
  fieldSites: FieldObservationSite[];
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
          fieldSites: Array.isArray(parsed.fieldSites) ? parsed.fieldSites : [],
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
    fieldSites: [],
  };
}

const AppShell: React.FC = () => {
  const [state, setState] = useState<PersistedState>(loadInitialState);
  const [activeTab, setActiveTab] = useState<ActiveTab>('registry');
  const [registrySubView, setRegistrySubView] = useState<'patterns' | 'taxonomy'>(
    'patterns'
  );
  const [selectedPatternId, setSelectedPatternId] = useState<string>(
    () => state.patterns[0]?.id ?? 'UPRP-001'
  );
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Google Maps Case A Quota Defense State
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  // Firebase Auth + Google Workspace Access Token State
  const [isCheckingAuth, setIsCheckingAuth] = useState(isFirebaseConfigured);
  const [needsAuth, setNeedsAuth] = useState(isFirebaseConfigured);
  const [localModeBypass, setLocalModeBypass] = useState(!isFirebaseConfigured);
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [isSyncingCloud, setIsSyncingCloud] = useState(false);
  const [cloudSyncedCount, setCloudSyncedCount] = useState(0);

  useEffect(() => {
    const onQuotaExceeded = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  useEffect(() => {
    const unsubscribe = initAuth(
      (signedInUser, token) => {
        setUser(signedInUser);
        setAccessToken(token);
        setNeedsAuth(false);
        setIsCheckingAuth(false);
      },
      () => {
        setUser(null);
        setAccessToken(null);
        setNeedsAuth(true);
        setIsCheckingAuth(false);
      }
    );
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!user) return;
    let active = true;
    loadUserWorkspaceFromFirestore(user.uid)
      .then((remote) => {
        if (!active) return;
        setCloudSyncedCount(remote.patterns.length);
        if (remote.patterns.length > 0) {
          setState((prev) => ({
            patterns: remote.patterns,
            evidence:
              remote.evidence.length > 0 ? remote.evidence : prev.evidence,
            classifications:
              remote.classifications.length > 0
                ? remote.classifications
                : prev.classifications,
            fieldSites: remote.fieldSites,
          }));
        } else if (remote.fieldSites.length > 0) {
          setState((prev) => ({ ...prev, fieldSites: remote.fieldSites }));
        }
      })
      .catch(() => {
        // Error surfaced by ErrorBoundary / console if fatal
      });
    return () => {
      active = false;
    };
  }, [user]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const handleLogin = async () => {
    if (!isFirebaseConfigured) {
      setAuthNotice(
        'Firebase is not configured. Add VITE_FIREBASE_* variables to .env or provide firebase-applet-config.json.'
      );
      return;
    }
    setIsSigningIn(true);
    setAuthNotice(null);
    try {
      const result = await googleSignIn();
      if (result) {
        setUser(result.user);
        setAccessToken(result.accessToken);
        setNeedsAuth(false);
        setLocalModeBypass(false);
      }
    } catch {
      setAuthNotice(
        'Sign-in was cancelled or blocked. Please allow pop-ups and try again.'
      );
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    setUser(null);
    setAccessToken(null);
    setNeedsAuth(true);
  };

  const handleRequireReauth = () => {
    clearAccessToken();
    setAccessToken(null);
    setAuthNotice('Your Google Workspace session expired. Please sign in again.');
  };

  const handleSyncSeedToCloud = async () => {
    if (!user) return;
    setIsSyncingCloud(true);
    try {
      await syncLocalSeedToFirestore(
        user.uid,
        state.patterns,
        state.evidence,
        state.classifications
      );
      setCloudSyncedCount(state.patterns.length);
    } finally {
      setIsSyncingCloud(false);
    }
  };

  const handleCreatePattern = async (record: PatternRecord) => {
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
    setRegistrySubView('patterns');
    if (user) {
      await savePatternToFirestore(user.uid, record);
    }
  };

  const handleAddRelation = async (
    sourceId: string,
    targetId: string,
    relationType: RelationType,
    description: string
  ) => {
    let updatedPattern: PatternRecord | undefined;
    setState((prev) => ({
      ...prev,
      patterns: prev.patterns.map((p) => {
        if (p.id !== sourceId) return p;
        const nextRels = [
          ...p.relationships,
          {
            target_pattern_id: targetId,
            relation_type: relationType,
            description: description || undefined,
          },
        ];
        updatedPattern = { ...p, relationships: nextRels };
        return updatedPattern;
      }),
    }));
    if (user && updatedPattern) {
      await updatePatternRelationsInFirestore(
        user.uid,
        updatedPattern,
        updatedPattern.relationships
      );
    }
  };

  const handleAddEvidence = async (record: EvidenceRecord) => {
    setState((prev) => ({
      ...prev,
      evidence: [record, ...prev.evidence],
    }));
    if (user) {
      await saveEvidenceToFirestore(user.uid, record);
    }
  };

  const handleUpdateEvidenceStatus = async (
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
    if (user) {
      await updateEvidenceStatusInFirestore(user.uid, evidenceId, status);
    }
  };

  const handleAddCategory = async (
    patternId: string,
    category: ClassificationCategory
  ) => {
    let nextCategories: ClassificationCategory[] = [category];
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
        classifications: prev.classifications.map((c) => {
          if (c.pattern_id !== patternId) return c;
          nextCategories = [...c.categories, category];
          return { ...c, categories: nextCategories };
        }),
      };
    });
    if (user) {
      await updateClassificationCategoriesInFirestore(
        user.uid,
        patternId,
        nextCategories
      );
    }
  };

  const handleAddFieldSite = async (site: FieldObservationSite) => {
    setState((prev) => ({
      ...prev,
      fieldSites: [site, ...prev.fieldSites],
    }));
    if (user) {
      await saveFieldSiteToFirestore(user.uid, site);
    }
  };

  const handleDeleteFieldSite = async (siteId: string) => {
    setState((prev) => ({
      ...prev,
      fieldSites: prev.fieldSites.filter((s) => s.siteId !== siteId),
    }));
    if (user) {
      await deleteFieldSiteFromFirestore(user.uid, siteId);
    }
  };

  const handleResetSeed = () => {
    localStorage.removeItem(STORAGE_KEY);
    setState({
      patterns: INITIAL_PATTERNS,
      evidence: INITIAL_EVIDENCE,
      classifications: INITIAL_CLASSIFICATIONS,
      fieldSites: [],
    });
    setSelectedPatternId(INITIAL_PATTERNS[0].id);
  };

  const navItems: { id: ActiveTab; label: string }[] = [
    { id: 'registry', label: 'Registry' },
    { id: 'evidence', label: 'Evidence' },
    { id: 'dfa', label: 'DFA Analyzer' },
    { id: 'map', label: 'Field Map' },
    { id: 'workspace', label: 'Workspace' },
  ];

  if (isCheckingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-sm text-slate-600">
        Checking session...
      </div>
    );
  }

  if (needsAuth && !localModeBypass) {
    return (
      <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
        {mapsQuotaExceeded && (
          <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
            <span>
              Google Maps Platform quota reached. If you are the app owner, visit{' '}
              <a
                href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
                target="_blank"
                rel="noopener noreferrer"
                className="underline font-semibold text-amber-950 hover:text-amber-800"
              >
                maps developer site
              </a>{' '}
              for instructions to update your account.
            </span>
          </div>
        )}
        <main className="flex-1 flex items-center justify-center p-6">
          <div className="w-full max-w-xl rounded-lg border border-slate-200 bg-white p-8 space-y-6">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
                UPRP Research Workbench
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Sign in with Google to synchronize universal pattern records and field
                observation sites with Cloud Firestore, manage research files in Google Drive,
                and connect courses in Google Classroom.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 border-y border-slate-100 py-4 text-xs text-slate-600 sm:grid-cols-2">
              <div>
                <div className="font-semibold text-slate-900">
                  Google Drive &amp; Classroom
                </div>
                <p className="mt-1">
                  Export pattern registries, browse files, and inspect course coursework.
                </p>
              </div>
              <div>
                <div className="font-semibold text-slate-900">
                  Firestore &amp; Geospatial Map
                </div>
                <p className="mt-1">
                  Persist empirical sites pinned via Google Maps Places search and DFA models.
                </p>
              </div>
            </div>

            {authNotice && (
              <p className="rounded border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                {authNotice}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-4">
              <GoogleSignInButton
                onClick={() => void handleLogin()}
                disabled={isSigningIn}
                label={isSigningIn ? 'Signing in...' : 'Sign in with Google'}
              />
              <button
                type="button"
                onClick={() => setLocalModeBypass(true)}
                className="text-xs font-medium text-slate-600 underline hover:text-slate-900 cursor-pointer"
              >
                Continue in local-only mode
              </button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Tier 1/2 Google Maps Quota Defense Banner */}
      {mapsQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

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

          {/* Zone 2: 5 concise single-line nav links */}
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
          <div className="space-y-6">
            <div className="inline-flex items-center gap-1 rounded-lg bg-slate-200/70 p-1">
              <button
                type="button"
                onClick={() => setRegistrySubView('patterns')}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  registrySubView === 'patterns'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Pattern Registry
              </button>
              <button
                type="button"
                onClick={() => setRegistrySubView('taxonomy')}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  registrySubView === 'taxonomy'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Taxonomy Matrix
              </button>
            </div>

            {registrySubView === 'patterns' ? (
              <PatternRegistryView
                patterns={state.patterns}
                evidence={state.evidence}
                classifications={state.classifications}
                selectedPatternId={selectedPatternId}
                onSelectPattern={setSelectedPatternId}
                onAddRelation={(s, t, r, d) => void handleAddRelation(s, t, r, d)}
              />
            ) : (
              <TaxonomyMatrixView
                patterns={state.patterns}
                evidence={state.evidence}
                classifications={state.classifications}
                onAddCategory={(pid, cat) => void handleAddCategory(pid, cat)}
              />
            )}
          </div>
        )}

        {activeTab === 'evidence' && (
          <EvidenceLedgerView
            evidence={state.evidence}
            patterns={state.patterns}
            onAddEvidence={(ev) => void handleAddEvidence(ev)}
            onUpdateStatus={(id, st) => void handleUpdateEvidenceStatus(id, st)}
          />
        )}

        {activeTab === 'dfa' && <DFAScalingView />}

        {activeTab === 'map' && (
          <FieldObservationMapView
            patterns={state.patterns}
            fieldSites={state.fieldSites}
            onAddSite={handleAddFieldSite}
            onDeleteSite={handleDeleteFieldSite}
          />
        )}

        {activeTab === 'workspace' && (
          <WorkspaceHubView
            user={user}
            accessToken={accessToken}
            patterns={state.patterns}
            isSigningIn={isSigningIn}
            authNotice={authNotice}
            onSignIn={handleLogin}
            onSignOut={handleLogout}
            onRequireReauth={handleRequireReauth}
            onSyncSeedToCloud={handleSyncSeedToCloud}
            isSyncingCloud={isSyncingCloud}
            cloudSyncedCount={cloudSyncedCount}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-4 text-xs text-slate-500">
          <span>
            Universal Recurring Patterns Platform · {state.patterns.length} patterns ·{' '}
            {state.evidence.length} evidence records · {state.fieldSites.length} field sites
          </span>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={handleResetSeed}
              className="text-slate-600 underline hover:text-slate-900 cursor-pointer"
            >
              Reset sample workspace
            </button>
          </div>
        </div>
      </footer>

      <NewPatternModal
        isOpen={isModalOpen}
        nextSuggestedNumber={state.patterns.length + 1}
        existingIds={state.patterns.map((p) => p.id)}
        onClose={() => setIsModalOpen(false)}
        onCreate={(rec) => void handleCreatePattern(rec)}
      />
    </div>
  );
};

export const App: React.FC = () => (
  <ErrorBoundary>
    <AppShell />
  </ErrorBoundary>
);

export default App;

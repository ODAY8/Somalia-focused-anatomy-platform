import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AnatomyDatabase,
  AnatomyStructure,
  Gender,
  SYSTEM_CONFIGS,
  SystemKey,
} from './types/anatomy';
import type {
  CitationsDatabase,
  LanguageMode,
  SomaliLocalizationDatabase,
  SourceCitation,
  TerminologyRegistryDatabase,
  TerminologyRegistryRecord,
} from './types/terminology';
import {
  classifyMuscularStructure,
  INITIAL_MUSCLE_SUBCATEGORY_VISIBILITY,
  MuscleSubcategory,
} from './utils/muscleCategories';
import { AnatomyCanvas } from './components/AnatomyCanvas';
import { LayerControls } from './components/LayerControls';
import { StructureInspector } from './components/StructureInspector';
import { AboutPage } from './components/AboutPage';
import { SomaliReviewModal } from './components/SomaliReviewModal';
import { AnatomyExamMode } from './components/AnatomyExamMode';
import { AnatomyCurriculumDashboard } from './components/AnatomyCurriculumDashboard';
import { AnatomyCourseDetail } from './components/AnatomyCourseDetail';
import { AnatomyLessonView } from './components/AnatomyLessonView';
import { AnatomyRevisionDashboard } from './components/AnatomyRevisionDashboard';
import { AnatomyDissectionWorkspace } from './components/AnatomyDissectionWorkspace';
import type { AnatomyDissectionDatabase } from './types/anatomyDissection';
import { AnatomySimulationDashboard } from './components/AnatomySimulationDashboard';
import type { AnatomySimulationsDatabase } from './types/anatomySimulation';
import { AnatomyCaseDashboard } from './components/AnatomyCaseDashboard';
import { AnatomyCaseWorkspace } from './components/AnatomyCaseWorkspace';
import type { AnatomyCaseDefinition, AnatomyCasesDatabase } from './types/anatomyCase';
import { AnatomyAssessmentDashboard } from './components/AnatomyAssessmentDashboard';
import { AccountBackupPanel } from './components/AccountBackupPanel';
import { RolePlatformDashboard } from './components/RolePlatformDashboard';
import { AppShellNav, type PrimaryNavDestination } from './components/AppShellNav';
import { HomeDashboard } from './components/HomeDashboard';
import { useAuth } from './contexts/AuthContext';
import { storageAdapter, type StorageDiagnostics } from './services/storageAdapter';
import {
  getUserScopeId,
  migrateAnonymousProgressToAccount,
  previewAnonymousProgress,
  type AnonymousMigrationPreview,
} from './services/accountSyncService';
import type { SyncStatus } from './types/platform';
import { getCurrentAppRoute, navigateToRoute, type AppRouteKey } from './utils/appRouter';
import { usePwaFoundation } from './services/pwaCapabilities';
import { useServiceWorkerManager } from './services/swRegistration';
import { useOfflineStatusManager } from './services/offlineStatus';
import {
  enqueueLearningOutboxOperations,
  getOutboxSummaryForUser,
} from './services/backgroundSyncService';
import { synchronizeAccountCycle } from './services/crossDeviceSyncService';
import {
  resolveAnatomicalContext,
  resolveMeshForCanonicalIdInGender,
  type AnatomicalResolutionStatus,
} from './utils/anatomicalContextResolver';
import {
  AnatomyViewControls,
  type CameraViewPreset,
  type SpatialExplorationPreset,
} from './components/AnatomyViewControls';
import { AnatomySectionalControls } from './components/AnatomySectionalControls';
import { INITIAL_CLIPPING_STATE, type ClippingState } from './utils/anatomyClipping';
import type { AnatomyRelationshipsDatabase } from './types/anatomyRelationship';
import { buildRelationshipGraphIndex } from './utils/anatomyRelationshipGraph';
import type { RecallRating } from './types/anatomyRevision';
import type {
  AnatomyCurriculumDatabase,
  CurriculumCourse,
  CurriculumLesson,
  CurriculumModule,
  LearningPathway,
} from './types/anatomyCurriculum';
import type {
  AnatomyAssessmentQuestion,
  AnatomyAssessmentsDatabase,
  AnatomyQuestionBankDatabase,
  ExamScoreBreakdown,
  StructuredAssessmentDefinition,
} from './types/anatomyAssessment';
import type {
  AnatomyKnowledgeCheckQuestion,
  AnatomyKnowledgeChecksDatabase,
} from './components/AnatomyKnowledgeCheck';
import type {
  AnatomyExplanationRecord,
  AnatomyExplanationsDatabase,
} from './types/anatomyExplanation';
import {
  dismissAdaptiveRecommendation,
  loadLearningProgress,
  recordCaseQuestionAnswered,
  recordCaseSectionProgress,
  recordConceptExplored,
  recordDissectionLessonStep,
  recordExamAttempt,
  recordKnowledgeCheckAttempt,
  recordLessonVisited,
  recordRegionExplored,
  recordRevisionReview,
  recordSimulationStepExplored,
  recordStructuredAssessmentAttempt,
  recordStudySessionStart,
  resetCaseProgress,
  saveLearningProgress,
  toggleLessonCompleted,
  toggleSectionCompleted,
  toggleStudyPlanItemCompleted,
  type AnatomyLearningProgress,
  type LastVisitedLessonRef,
} from './utils/anatomyLearningProgress';
import { Activity, Award, BookMarked, BookOpen, Brain, Compass, EyeOff, FileText, GraduationCap, Layers, RotateCcw, Tag, X } from 'lucide-react';

const INITIAL_VISIBILITY: Record<SystemKey, boolean> = SYSTEM_CONFIGS.reduce(
  (acc, cfg) => {
    acc[cfg.key] = cfg.defaultVisible;
    return acc;
  },
  {} as Record<SystemKey, boolean>
);

const INITIAL_OPACITY: Record<SystemKey, number> = SYSTEM_CONFIGS.reduce(
  (acc, cfg) => {
    acc[cfg.key] = cfg.defaultOpacity;
    return acc;
  },
  {} as Record<SystemKey, number>
);

export const App: React.FC = () => {
  const auth = useAuth();
  const pwa = usePwaFoundation();
  const sw = useServiceWorkerManager();
  const [db, setDb] = useState<AnatomyDatabase | null>(null);
  const [archivedIds, setArchivedIds] = useState<Set<string>>(() => new Set());
  const [registryRecords, setRegistryRecords] = useState<Record<string, TerminologyRegistryRecord>>({});
  const [registryConcepts, setRegistryConcepts] = useState<TerminologyRegistryDatabase['concepts']>({});
  const [explanationsMap, setExplanationsMap] = useState<Record<string, AnatomyExplanationRecord>>({});
  const [questionsByConcept, setQuestionsByConcept] = useState<Record<string, AnatomyKnowledgeCheckQuestion>>({});
  const [questionsById, setQuestionsById] = useState<Record<string, AnatomyKnowledgeCheckQuestion>>({});
  const [, setTotalQuestionsCount] = useState<number>(0);
  const [assessmentBank, setAssessmentBank] = useState<AnatomyAssessmentQuestion[]>([]);
  const [structuredAssessments, setStructuredAssessments] = useState<StructuredAssessmentDefinition[]>([]);
  const [questionBankDb, setQuestionBankDb] = useState<AnatomyQuestionBankDatabase | null>(null);
  const [assessmentCentreOpen, setAssessmentCentreOpen] = useState<boolean>(false);
  const [appRoute, setAppRoute] = useState<AppRouteKey>(() => getCurrentAppRoute());
  const [homeOpen, setHomeOpen] = useState<boolean>(() => getCurrentAppRoute() === 'home');
  const [layersMobileOpen, setLayersMobileOpen] = useState<boolean>(false);
  const [layersDesktopOpen, setLayersDesktopOpen] = useState<boolean>(true);
  const [accountPanelOpen, setAccountPanelOpen] = useState<boolean>(() => {
    const r = getCurrentAppRoute();
    return r === 'account' || r === 'sign_in' || r === 'register';
  });

  // PR-07B: Automatically open the Account panel when a PASSWORD_RECOVERY event or auth callback error arrives
  useEffect(() => {
    if (auth.isPasswordRecovery || auth.callbackError) {
      setAccountPanelOpen(true);
      setHomeOpen(false);
      if (appRoute !== 'account') {
        setAppRoute('account');
        navigateToRoute('account');
      }
    }
  }, [auth.isPasswordRecovery, auth.callbackError, appRoute]);
  const [storageDiagnostics, setStorageDiagnostics] = useState<StorageDiagnostics>(() =>
    storageAdapter.getDiagnostics()
  );
  const [activeProgressScope, setActiveProgressScope] = useState<string | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('local_only');
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [pendingOutboxCount, setPendingOutboxCount] = useState<number>(0);
  const activeUserIdRef = useRef<string | null>(null);
  activeUserIdRef.current = auth.user?.id ?? null;
  const suppressNextOutboxEnqueueRef = useRef<boolean>(false);
  const offlineStatus = useOfflineStatusManager({
    activeBackend: storageDiagnostics.activeBackend,
    indexedDbAvailable: storageDiagnostics.indexedDbAvailable,
    isAuthenticated: Boolean(auth.user),
    syncStatus,
    totalCachedEntries: sw.diagnostics.totalCachedEntries,
  });
  const [pendingMigrationPreview, setPendingMigrationPreview] =
    useState<AnonymousMigrationPreview | null>(null);
  const [roleDashboardOpen, setRoleDashboardOpen] = useState<boolean>(false);
  const [curriculumDb, setCurriculumDb] = useState<AnatomyCurriculumDatabase | null>(null);
  const [curriculumOpen, setCurriculumOpen] = useState<boolean>(false);
  const [activePathway, setActivePathway] = useState<LearningPathway | null>(null);
  const [activeCourse, setActiveCourse] = useState<CurriculumCourse | null>(null);
  const [activeModule, setActiveModule] = useState<CurriculumModule | null>(null);
  const [activeLesson, setActiveLesson] = useState<CurriculumLesson | null>(null);
  const [examModeOpen, setExamModeOpen] = useState<boolean>(false);
  const [revisionOpen, setRevisionOpen] = useState<boolean>(false);
  const [revisionFocusConcepts, setRevisionFocusConcepts] = useState<string[] | null>(null);
  const [examBlindfoldActive, setExamBlindfoldActive] = useState<boolean>(false);
  const [learningPanelMode, setLearningPanelMode] = useState<'study' | 'relationships' | 'dashboard'>('study');
  const [relationshipsDb, setRelationshipsDb] = useState<AnatomyRelationshipsDatabase | null>(null);
  const [dissectionDb, setDissectionDb] = useState<AnatomyDissectionDatabase | null>(null);
  const [dissectionOpen, setDissectionOpen] = useState<boolean>(false);
  const [simulationsDb, setSimulationsDb] = useState<AnatomySimulationsDatabase | null>(null);
  const [simulationsOpen, setSimulationsOpen] = useState<boolean>(false);
  const [launchSimulationId, setLaunchSimulationId] = useState<string | null>(null);
  const [casesDb, setCasesDb] = useState<AnatomyCasesDatabase | null>(null);
  const [casesOpen, setCasesOpen] = useState<boolean>(false);
  const [activeCase, setActiveCase] = useState<AnatomyCaseDefinition | null>(null);
  const [returnCaseFromSim, setReturnCaseFromSim] = useState<AnatomyCaseDefinition | null>(null);
  const [highlightedRelatedConceptId, setHighlightedRelatedConceptId] = useState<string | null>(null);
  const [originConceptId, setOriginConceptId] = useState<string | null>(null);
  const [learningProgress, setLearningProgress] = useState<AnatomyLearningProgress>(() =>
    recordStudySessionStart(loadLearningProgress())
  );
  const [citations, setCitations] = useState<Record<string, SourceCitation>>({});
  const [languageMode, setLanguageMode] = useState<LanguageMode>('en');
  const [somaliDb, setSomaliDb] = useState<SomaliLocalizationDatabase | null>(null);
  const [somaliLoadError, setSomaliLoadError] = useState<boolean>(false);
  const somaliRequestedRef = useRef(false);
  const [dbError, setDbError] = useState<string | null>(null);
  const [showAbout, setShowAbout] = useState(false);
  const [showReviewQueue, setShowReviewQueue] = useState(false);
  const [gender, setGender] = useState<Gender>('male');

  const [layerVisibility, setLayerVisibility] =
    useState<Record<SystemKey, boolean>>(INITIAL_VISIBILITY);
  const [layerOpacity, setLayerOpacity] =
    useState<Record<SystemKey, number>>(INITIAL_OPACITY);
  const [muscleSubcategoryVisibility, setMuscleSubcategoryVisibility] = useState<
    Record<MuscleSubcategory, boolean>
  >(INITIAL_MUSCLE_SUBCATEGORY_VISIBILITY);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedSystem, setSelectedSystem] = useState<SystemKey | null>(null);
  const [preservedCanonicalId, setPreservedCanonicalId] = useState<string | null>(null);
  const [, setGenderSwitchResolutionStatus] = useState<AnatomicalResolutionStatus | null>(null);
  const [selectedAnchorWorld, setSelectedAnchorWorld] = useState<[number, number, number] | null>(null);
  const [showCallout, setShowCallout] = useState<boolean>(true);
  const [showExplanation, setShowExplanation] = useState<boolean>(true);
  const [clippingState, setClippingState] = useState<ClippingState>(INITIAL_CLIPPING_STATE);
  const [dimSurrounding, setDimSurrounding] = useState<boolean>(false);
  const [hiddenIds, setHiddenIds] = useState<Set<string>>(() => new Set());
  const [isolatedId, setIsolatedId] = useState<string | null>(null);
  const [cameraFocusTarget, setCameraFocusTarget] = useState<{
    target: [number, number, number];
    distance?: number;
    direction?: [number, number, number];
    nonce: number;
  } | null>(null);
  useEffect(() => {
    let active = true;
    fetch('/data/anatomy_data.json')
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data: AnatomyDatabase) => {
        if (active) setDb(data);
      })
      .catch((err) => {
        if (active)
          setDbError(
            err instanceof Error ? err.message : 'Failed to load anatomy database'
          );
      });
    fetch('/data/terminology_registry.json')
      .then((res) => (res.ok ? res.json() : null))
      .then((reg: TerminologyRegistryDatabase | null) => {
        if (!active || !reg?.records) return;
        const archived = new Set<string>();
        for (const rec of Object.values(reg.records)) {
          if (rec.lifecycleStatus === 'archived_rollback') {
            archived.add(rec.id);
          }
        }
        setArchivedIds(archived);
        setRegistryRecords(reg.records);
        setRegistryConcepts(reg.concepts ?? {});
      })
      .catch(() => {
        // Non-fatal: viewer retains full anatomy_data.json compatibility if registry is absent
      });

    fetch('/data/citations.json')
      .then((res) => (res.ok ? res.json() : null))
      .then((citDb: CitationsDatabase | null) => {
        if (!active || !citDb?.citations) return;
        setCitations(citDb.citations);
      })
      .catch(() => {
        // Non-fatal fallback
      });

    fetch('/data/anatomy_explanations.json')
      .then((res) => (res.ok ? res.json() : null))
      .then((expDb: AnatomyExplanationsDatabase | null) => {
        if (!active || !expDb?.records) return;
        setExplanationsMap(expDb.records);
      })
      .catch(() => {
        // Non-fatal fallback: panel displays "Anatomical explanation not yet available."
      });

    fetch('/data/anatomy_knowledge_checks.json')
      .then((res) => (res.ok ? res.json() : null))
      .then((kcDb: AnatomyKnowledgeChecksDatabase | null) => {
        if (!active || !kcDb?.questions) return;
        const mapByConcept: Record<string, AnatomyKnowledgeCheckQuestion> = {};
        const mapById: Record<string, AnatomyKnowledgeCheckQuestion> = {};
        for (const q of kcDb.questions) {
          mapByConcept[q.canonicalConceptId] = q;
          mapById[q.questionId] = q;
        }
        setQuestionsByConcept(mapByConcept);
        setQuestionsById(mapById);
        setTotalQuestionsCount(kcDb.questions.length);
      })
      .catch(() => {
        // Non-fatal fallback
      });

    fetch('/data/anatomy_assessments.json')
      .then((res) => (res.ok ? res.json() : null))
      .then((asmtDb: AnatomyAssessmentsDatabase | null) => {
        if (!active || !asmtDb?.questions) return;
        setAssessmentBank(asmtDb.questions);
        if (Array.isArray(asmtDb.assessments)) {
          setStructuredAssessments(asmtDb.assessments);
        }
      })
      .catch(() => {
        // Non-fatal fallback
      });

    fetch('/data/anatomy_question_bank.json')
      .then((res) => (res.ok ? res.json() : null))
      .then((qb: AnatomyQuestionBankDatabase | null) => {
        if (!active || !qb?.questions) return;
        setQuestionBankDb(qb);
      })
      .catch(() => {
        // Non-fatal fallback
      });

    fetch('/data/anatomy_curriculum.json')
      .then((res) => (res.ok ? res.json() : null))
      .then((curDb: AnatomyCurriculumDatabase | null) => {
        if (!active || !curDb?.pathways) return;
        setCurriculumDb(curDb);
      })
      .catch(() => {
        // Non-fatal fallback
      });

    fetch('/data/anatomy_relationships.json')
      .then((res) => (res.ok ? res.json() : null))
      .then((relDb: AnatomyRelationshipsDatabase | null) => {
        if (!active || !relDb?.relationships) return;
        setRelationshipsDb(relDb);
      })
      .catch(() => {
        // Non-fatal fallback
      });

    fetch('/data/anatomy_dissection_regions.json')
      .then((res) => (res.ok ? res.json() : null))
      .then((disDb: AnatomyDissectionDatabase | null) => {
        if (!active || !disDb?.regions) return;
        setDissectionDb(disDb);
      })
      .catch(() => {
        // Non-fatal fallback
      });

    fetch('/data/anatomy_simulations.json')
      .then((res) => (res.ok ? res.json() : null))
      .then((simDb: AnatomySimulationsDatabase | null) => {
        if (!active || !simDb?.simulations) return;
        setSimulationsDb(simDb);
      })
      .catch(() => {
        // Non-fatal fallback
      });

    fetch('/data/anatomy_cases.json')
      .then((res) => (res.ok ? res.json() : null))
      .then((cDb: AnatomyCasesDatabase | null) => {
        if (!active || !cDb?.cases) return;
        setCasesDb(cDb);
      })
      .catch(() => {
        // Non-fatal fallback
      });
    return () => {
      active = false;
    };
  }, []);

  // Phase 5B-22 + 5B-24D + 5B-24G-B3 (F-15): Strict userScopeId isolation on startup, sign-in, sign-out & account switch.
  // Never leaks anonymous or previous-user progress into a newly signed-in account, and clears
  // account-owned in-memory fallback state when leaving an authenticated scope.
  const prevAuthScopeRef = useRef<string | null>(null);
  useEffect(() => {
    let active = true;
    const targetScope = getUserScopeId(auth.user?.id);
    const prevScope = prevAuthScopeRef.current;
    if (prevScope && prevScope !== 'anonymous' && prevScope !== targetScope) {
      storageAdapter.clearMemoryScope(prevScope);
      setLastSyncedAt(null);
    }
    prevAuthScopeRef.current = targetScope;
    setActiveProgressScope(null);

    if (targetScope === 'anonymous') {
      storageAdapter.initializeAndMigrate('anonymous').then(({ progress, diagnostics }) => {
        if (!active) return;
        setStorageDiagnostics(diagnostics);
        setLearningProgress(progress);
        setActiveProgressScope('anonymous');
      });
    } else {
      storageAdapter.readProgress(targetScope).then((accountProgress) => {
        if (!active) return;
        setStorageDiagnostics(storageAdapter.getDiagnostics(targetScope));
        setLearningProgress(accountProgress);
        setActiveProgressScope(targetScope);
      });
    }

    return () => {
      active = false;
    };
  }, [auth.user?.id]);

  // Persist progress strictly within the verified activeProgressScope (zero cross-account leakage)
  // and enqueue durable outbox operations for authenticated users (never anonymous).
  // Phase 5B-24G-B2 (F-08): Captures account scope & revalidates activeUserIdRef before enqueue/UI updates.
  useEffect(() => {
    const capturedUserId = auth.user?.id ?? null;
    const capturedInstitutionId = auth.profile?.institution_id ?? null;
    const scopeId = getUserScopeId(capturedUserId);
    if (activeProgressScope !== scopeId) return;

    // Avoid re-enqueuing cloud-reconciled state that was just committed via crossDeviceSyncService
    if (suppressNextOutboxEnqueueRef.current) {
      suppressNextOutboxEnqueueRef.current = false;
      return;
    }

    let cancelled = false;
    const isScopeStillActive = () =>
      !cancelled &&
      activeUserIdRef.current === capturedUserId &&
      getUserScopeId(activeUserIdRef.current) === scopeId;

    void storageAdapter.writeProgress(learningProgress, scopeId).then(async (res) => {
      if (!isScopeStillActive()) return;
      offlineStatus.reportLocalSaveResult(res);
      setStorageDiagnostics(storageAdapter.getDiagnostics(scopeId));
      if (capturedUserId && res.ok) {
        const enq = await enqueueLearningOutboxOperations({
          userId: capturedUserId,
          institutionId: capturedInstitutionId,
          progress: learningProgress,
        });
        if (!isScopeStillActive()) return;
        setPendingOutboxCount(enq.summary.totalCount);
        if (offlineStatus.snapshot.networkState !== 'online') {
          setSyncStatus('offline');
        } else if (enq.summary.totalCount > 0) {
          setSyncStatus('sync_pending');
        }
      }
    });

    if (!capturedUserId) {
      setPendingOutboxCount(0);
      setSyncStatus('local_only');
    }

    return () => {
      cancelled = true;
    };
  }, [
    learningProgress,
    auth.user,
    auth.profile?.institution_id,
    activeProgressScope,
    offlineStatus.reportLocalSaveResult,
    offlineStatus.snapshot.networkState,
  ]);

  // Phase 5B-24E + 5B-24G-B1: Pull-Reconcile-Before-Push single-flight sync orchestrator (zero polling!)
  const runDurableOutboxSync = useCallback(
    async (forceManual = false) => {
      const uid = auth.user?.id;
      if (!uid) {
        setPendingOutboxCount(0);
        setSyncStatus('local_only');
        return;
      }
      setSyncStatus('syncing');
      const cycle = await synchronizeAccountCycle({
        activeUserId: uid,
        institutionId: auth.profile?.institution_id ?? null,
        forceManual,
        getCurrentUserId: () => activeUserIdRef.current,
      });

      if (activeUserIdRef.current !== uid) return;

      if (cycle.reconciliation.status === 'local_write_failed') {
        offlineStatus.reportLocalSaveResult({
          ok: false,
          quotaExceeded: cycle.reconciliation.quotaExceeded,
          error: cycle.reconciliation.error,
        });
      }

      if (
        cycle.reconciliation.ok &&
        cycle.reconciliation.changed &&
        cycle.reconciliation.reconciledProgress
      ) {
        suppressNextOutboxEnqueueRef.current = true;
        setLearningProgress(cycle.reconciliation.reconciledProgress);
      }

      if (cycle.outbox) {
        setPendingOutboxCount(
          cycle.outbox.remainingPendingCount + cycle.outbox.needsAttentionCount
        );
      } else {
        const summary = await getOutboxSummaryForUser(uid);
        if (activeUserIdRef.current === uid) {
          setPendingOutboxCount(summary.totalCount);
        }
      }

      setSyncStatus(cycle.syncStatus);
      if (cycle.ok && cycle.syncStatus === 'synced') {
        setLastSyncedAt(new Date().toISOString());
      }
      offlineStatus.reportServerUnreachable(
        cycle.syncStatus === 'sync_failed' &&
          cycle.reconciliation.status !== 'local_write_failed'
      );
    },
    [auth.user?.id, auth.profile?.institution_id, offlineStatus.reportLocalSaveResult, offlineStatus.reportServerUnreachable]
  );

  useEffect(() => {
    const uid = auth.user?.id;
    if (!uid) {
      setPendingOutboxCount(0);
      return;
    }
    let active = true;
    void getOutboxSummaryForUser(uid).then((summary) => {
      if (!active) return;
      setPendingOutboxCount(summary.totalCount);
    });

    // Phase 5B-24G-B1: Single ordered Pull-Reconcile-Before-Push cycle on sign-in / startup
    if (navigator.onLine !== false) {
      void runDurableOutboxSync(false);
    }

    const onOnline = () => void runDurableOutboxSync(false);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        void runDurableOutboxSync(false);
      }
    };
    const onSwMessage = (ev: MessageEvent) => {
      if (ev.data && typeof ev.data === 'object' && ev.data.type === 'VAL_BACKGROUND_SYNC_TRIGGER') {
        void runDurableOutboxSync(false);
      }
    };

    window.addEventListener('online', onOnline);
    document.addEventListener('visibilitychange', onVisibility);
    navigator.serviceWorker?.addEventListener?.('message', onSwMessage);
    return () => {
      active = false;
      window.removeEventListener('online', onOnline);
      document.removeEventListener('visibilitychange', onVisibility);
      navigator.serviceWorker?.removeEventListener?.('message', onSwMessage);
    };
  }, [auth.user?.id, runDurableOutboxSync]);

  // Detect anonymous local progress when a user signs in (ask before migrating; never auto-overwrite!)
  useEffect(() => {
    if (!auth.user) {
      setPendingMigrationPreview(null);
      setRoleDashboardOpen(false);
      setSyncStatus('local_only');
      return;
    }
    let active = true;
    storageAdapter.readProgress('anonymous').then((anonProg) => {
      if (!active) return;
      const prev = previewAnonymousProgress(anonProg);
      setPendingMigrationPreview(prev.hasData ? prev : null);
    });
    return () => {
      active = false;
    };
  }, [auth.user]);

  // Lightweight History API routing (supports direct URL load + browser back/forward)
  useEffect(() => {
    const applyRoute = (r: AppRouteKey) => {
      setAppRoute(r);
      if (r === 'home') {
        setHomeOpen(true);
        setCurriculumOpen(false);
        setAssessmentCentreOpen(false);
        setAccountPanelOpen(false);
      } else if (r === 'learning') {
        setHomeOpen(false);
        setCurriculumOpen(true);
        setAssessmentCentreOpen(false);
        setAccountPanelOpen(false);
      } else if (r === 'assessments') {
        setHomeOpen(false);
        setAssessmentCentreOpen(true);
        setCurriculumOpen(false);
        setAccountPanelOpen(false);
      } else if (r === 'account' || r === 'sign_in' || r === 'register') {
        setHomeOpen(false);
        setAccountPanelOpen(true);
        setCurriculumOpen(false);
        setAssessmentCentreOpen(false);
      } else {
        setHomeOpen(false);
        setAccountPanelOpen(false);
      }
    };
    applyRoute(getCurrentAppRoute());
    const onPopState = () => applyRoute(getCurrentAppRoute());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Lazy-load Somali localization ONLY when a Somali-containing mode (EN+SO or SO) is selected;
  // EN mode never fetches localization_so.json, and subsequent switches reuse cached data.
  useEffect(() => {
    if (languageMode === 'en' || somaliRequestedRef.current) return;
    somaliRequestedRef.current = true;
    let active = true;
    fetch('/data/localization_so.json')
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data: SomaliLocalizationDatabase) => {
        if (active) {
          setSomaliDb(data);
          setSomaliLoadError(false);
        }
      })
      .catch(() => {
        if (active) {
          setSomaliLoadError(true);
        }
      });
    return () => {
      active = false;
    };
  }, [languageMode]);

  const handleGenderChange = useCallback(
    (nextGender: Gender) => {
      setGender(nextGender);
      setSelectedAnchorWorld(null);
      setIsolatedId(null);
      setHiddenIds(new Set());

      const activeCanonical =
        (selectedId ? registryRecords[selectedId]?.canonicalConceptId : null) ??
        preservedCanonicalId;
      if (!activeCanonical) {
        setSelectedId(null);
        setSelectedSystem(null);
        setGenderSwitchResolutionStatus(null);
        return;
      }

      const activeSide = selectedId ? registryRecords[selectedId]?.side ?? null : null;
      const mapped = resolveMeshForCanonicalIdInGender({
        canonicalConceptId: activeCanonical,
        gender: nextGender,
        preferredSide: activeSide,
        preferredMeshId: selectedId,
        concepts: registryConcepts,
        records: registryRecords,
        structures: db?.structures ?? {},
      });

      setPreservedCanonicalId(activeCanonical);
      if (mapped.status === 'mapped' && mapped.meshId && mapped.structure) {
        setSelectedId(mapped.meshId);
        setSelectedSystem(mapped.structure.system);
        setGenderSwitchResolutionStatus('resolved');
      } else {
        setSelectedId(null);
        setSelectedSystem(null);
        setGenderSwitchResolutionStatus('missing_model_mapping');
      }
    },
    [selectedId, preservedCanonicalId, registryRecords, registryConcepts, db?.structures]
  );

  const handleToggleLayer = useCallback((system: SystemKey) => {
    setLayerVisibility((prev) => ({ ...prev, [system]: !prev[system] }));
  }, []);

  const handleOpacityChange = useCallback((system: SystemKey, opacity: number) => {
    setLayerOpacity((prev) => ({ ...prev, [system]: opacity }));
  }, []);

  const handleToggleMuscleSubcategory = useCallback((category: MuscleSubcategory) => {
    setMuscleSubcategoryVisibility((prev) => ({
      ...prev,
      [category]: !prev[category],
    }));
  }, []);

  const handleSelectMesh = useCallback(
    (id: string, system: SystemKey, worldPoint?: [number, number, number]) => {
      setSelectedId(id);
      setSelectedSystem(system);
      setPreservedCanonicalId(registryRecords[id]?.canonicalConceptId ?? null);
      setGenderSwitchResolutionStatus(null);
      setSelectedAnchorWorld(worldPoint ?? null);
      setLearningPanelMode('study');
      setShowExplanation(true);
    },
    [registryRecords]
  );

  const handleClearSelection = useCallback(() => {
    setSelectedId(null);
    setSelectedSystem(null);
    setPreservedCanonicalId(null);
    setGenderSwitchResolutionStatus(null);
    setSelectedAnchorWorld(null);
    setHighlightedRelatedConceptId(null);
    setOriginConceptId(null);
  }, []);

  const handleRestoreCompleteModel = useCallback(() => {
    setLayerVisibility(INITIAL_VISIBILITY);
    setLayerOpacity(INITIAL_OPACITY);
    setMuscleSubcategoryVisibility(INITIAL_MUSCLE_SUBCATEGORY_VISIBILITY);
    setClippingState(INITIAL_CLIPPING_STATE);
    setDimSurrounding(false);
    setHiddenIds(new Set());
    setIsolatedId(null);
    if (db?.bounds) {
      setCameraFocusTarget({
        target: db.bounds.center,
        distance: Math.max(db.bounds.size[1] * 1.62, 2.2),
        direction: [0, 0.02, 1],
        nonce: Date.now(),
      });
    }
  }, [db]);

  const handleSelectCameraPreset = useCallback(
    (preset: CameraViewPreset) => {
      if (!db?.bounds) return;
      const directions: Record<CameraViewPreset, [number, number, number]> = {
        front: [0, 0.02, 1],
        back: [0, 0.02, -1],
        left: [1, 0.02, 0],
        right: [-1, 0.02, 0],
        superior: [0, 1, 0.08],
        inferior: [0, -1, 0.08],
      };
      setCameraFocusTarget({
        target: db.bounds.center,
        distance: Math.max(db.bounds.size[1] * 1.62, 2.2),
        direction: directions[preset],
        nonce: Date.now(),
      });
    },
    [db]
  );

  const handleApplySpatialPreset = useCallback((preset: SpatialExplorationPreset) => {
    setIsolatedId(null);
    setHiddenIds(new Set());
    if (preset === 'full_body') {
      setLayerVisibility(INITIAL_VISIBILITY);
      setLayerOpacity(INITIAL_OPACITY);
      return;
    }
    const vis: Record<SystemKey, boolean> = {
      skin: false,
      skeleton: preset === 'skeletal',
      muscles: preset === 'muscular',
      organs: preset === 'organs',
      vessels: preset === 'cardiovascular',
      nerves: preset === 'nervous',
    };
    // Keep subtle transparent skeleton context for deep vessels/nerves/organs orientation
    if (preset === 'cardiovascular' || preset === 'nervous' || preset === 'organs') {
      vis.skeleton = true;
    }
    setLayerVisibility(vis);
    setLayerOpacity({
      ...INITIAL_OPACITY,
      skeleton: preset === 'skeletal' ? 1 : 0.22,
      muscles: preset === 'muscular' ? 1 : INITIAL_OPACITY.muscles,
      organs: 1,
      vessels: 1,
      nerves: 1,
    });
  }, []);

  const handleSelectFromSearch = useCallback((structure: AnatomyStructure) => {
    setLayerVisibility((prev) => ({ ...prev, [structure.system]: true }));
    if (structure.system === 'muscles') {
      const cat = classifyMuscularStructure(structure.id);
      setMuscleSubcategoryVisibility((prev) => (prev[cat] ? prev : { ...prev, [cat]: true }));
    }
    // If selecting an internal structure while Skin is at 100%, switch Skin to 25% X-Ray so it's visible
    if (structure.system !== 'skin') {
      setLayerOpacity((prev) => (prev.skin >= 0.99 ? { ...prev, skin: 0.25 } : prev));
    }
    setHiddenIds((prev) => {
      if (!prev.has(structure.id)) return prev;
      const next = new Set(prev);
      next.delete(structure.id);
      return next;
    });
    setIsolatedId(null);
    setSelectedId(structure.id);
    setSelectedSystem(structure.system);
    setSelectedAnchorWorld(null);
    setLearningPanelMode('study');
    setShowExplanation(true);
    setCameraFocusTarget({
      target: structure.center,
      distance: 0.55,
      nonce: Date.now(),
    });
  }, []);

  const handleToggleHide = useCallback((id: string) => {
    setHiddenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);

  const handleToggleIsolate = useCallback((id: string) => {
    setIsolatedId((prev) => (prev === id ? null : id));
  }, []);

  const handleFocusStructure = useCallback((structure: AnatomyStructure) => {
    setCameraFocusTarget({
      target: structure.center,
      distance: 0.5,
      nonce: Date.now(),
    });
  }, []);

  const handleResetCamera = useCallback(() => {
    if (!db?.bounds) return;
    setCameraFocusTarget({
      target: db.bounds.center,
      distance: Math.max(db.bounds.size[1] * 1.62, 2.2),
      nonce: Date.now(),
    });
  }, [db]);

  const structures = db?.structures ?? {};
  const selectedStructure = selectedId ? structures[selectedId] ?? null : null;
  const selectedRegistryRecord = selectedId ? registryRecords[selectedId] ?? null : null;
  const selectedCanonicalId = selectedRegistryRecord?.canonicalConceptId ?? null;
  const selectedExplanationRecord = selectedCanonicalId
    ? explanationsMap[selectedCanonicalId] ?? null
    : null;
  const selectedQuestion = selectedCanonicalId
    ? questionsByConcept[selectedCanonicalId] ?? null
    : null;

  // PR-11C: Single authoritative resolved anatomical context shared across Learn, Practice, Assessment & 3D Exam
  const resolvedAnatomicalContext = React.useMemo(() => {
    const activeCid = selectedCanonicalId ?? preservedCanonicalId;
    if (!selectedId && !activeCid) return null;
    return resolveAnatomicalContext({
      meshId: selectedId,
      canonicalConceptId: selectedId ? undefined : activeCid,
      gender,
      structures,
      records: registryRecords,
      concepts: registryConcepts,
      explanationsMap,
      knowledgeChecks: Object.values(questionsById),
      examQuestions: assessmentBank,
      questionBank: questionBankDb?.questions ?? [],
    });
  }, [
    selectedId,
    selectedCanonicalId,
    preservedCanonicalId,
    gender,
    structures,
    registryRecords,
    registryConcepts,
    explanationsMap,
    questionsById,
    assessmentBank,
    questionBankDb,
  ]);

  // Persist anonymous legacy localStorage mirror ONLY when in anonymous scope (never leak auth progress!)
  useEffect(() => {
    if (!auth.user && activeProgressScope === 'anonymous') {
      saveLearningProgress(learningProgress);
    }
  }, [learningProgress, auth.user, activeProgressScope]);

  // Track explored canonical concept whenever a structure is selected
  useEffect(() => {
    if (!selectedCanonicalId) return;
    setLearningProgress((prev) => recordConceptExplored(prev, selectedCanonicalId));
  }, [selectedCanonicalId]);

  const handleToggleSectionCompleted = useCallback(
    (canonicalConceptId: string, sectionKey: string) => {
      setLearningProgress((prev) => toggleSectionCompleted(prev, canonicalConceptId, sectionKey));
    },
    []
  );

  const handleRecordAttempt = useCallback((questionId: string, isCorrect: boolean) => {
    setLearningProgress((prev) => recordKnowledgeCheckAttempt(prev, questionId, isCorrect));
  }, []);

  const handleOpenCurriculumLesson = useCallback(
    (pw: LearningPathway, crs: CurriculumCourse, mod: CurriculumModule, les: CurriculumLesson) => {
      setActivePathway(pw);
      setActiveCourse(crs);
      setActiveModule(mod);
      setActiveLesson(les);
      setLearningProgress((prev) =>
        recordLessonVisited(prev, {
          pathwayId: pw.pathwayId,
          courseId: crs.courseId,
          moduleId: mod.moduleId,
          lessonId: les.lessonId,
        })
      );
    },
    []
  );

  const handleContinueLearning = useCallback(
    (ref: LastVisitedLessonRef) => {
      if (!curriculumDb) return;
      const pw = curriculumDb.pathways.find((p) => p.pathwayId === ref.pathwayId);
      const crs = pw?.courses.find((c) => c.courseId === ref.courseId);
      const mod = crs?.modules.find((m) => m.moduleId === ref.moduleId);
      const les = mod?.lessons.find((l) => l.lessonId === ref.lessonId);
      if (pw && crs && mod && les) {
        handleOpenCurriculumLesson(pw, crs, mod, les);
      }
    },
    [curriculumDb, handleOpenCurriculumLesson]
  );

  const handleToggleLessonCompleted = useCallback((lessonId: string) => {
    setLearningProgress((prev) => toggleLessonCompleted(prev, lessonId));
  }, []);

  const handleRateRevisionConcept = useCallback(
    (canonicalConceptId: string, rating: RecallRating) => {
      setLearningProgress((prev) => recordRevisionReview(prev, canonicalConceptId, rating));
    },
    []
  );

  const questionIdToConceptId = React.useMemo(() => {
    const map: Record<string, string> = {};
    for (const [qid, q] of Object.entries(questionsById)) {
      map[qid] = q.canonicalConceptId;
    }
    return map;
  }, [questionsById]);

  // Canonical concepts that have an active 3D mesh bound for the current gender
  const availableCanonicalIdsForGender = React.useMemo(() => {
    const set = new Set<string>();
    for (const [cid, concept] of Object.entries(registryConcepts)) {
      const bindings = concept.meshBindings?.[gender] ?? [];
      if (bindings.some((id) => Boolean(structures[id]))) {
        set.add(cid);
      }
    }
    return set;
  }, [registryConcepts, gender, structures]);

  // Highlight & focus the exact active mesh during 3D structure identification exam (blindfolded!)
  const handleFocusExamStructure = useCallback(
    (canonicalConceptId: string | null) => {
      if (!canonicalConceptId) {
        setExamBlindfoldActive(false);
        return;
      }
      const concept = registryConcepts[canonicalConceptId];
      const bindings = concept?.meshBindings?.[gender] ?? [];
      const meshId = bindings.find((id) => Boolean(structures[id]));
      if (!meshId) return;
      const structure = structures[meshId];
      setExamBlindfoldActive(true);
      setLayerVisibility((prev) => ({ ...prev, [structure.system]: true }));
      if (structure.system === 'muscles') {
        const cat = classifyMuscularStructure(structure.id);
        setMuscleSubcategoryVisibility((prev) => (prev[cat] ? prev : { ...prev, [cat]: true }));
      }
      if (structure.system !== 'skin') {
        setLayerOpacity((prev) => (prev.skin >= 0.99 ? { ...prev, skin: 0.25 } : prev));
      }
      setIsolatedId(null);
      setSelectedId(structure.id);
      setSelectedSystem(structure.system);
      setSelectedAnchorWorld(null);
      setCameraFocusTarget({
        target: structure.center,
        distance: 0.55,
        nonce: Date.now(),
      });
    },
    [registryConcepts, gender, structures]
  );

  const handleFocusRevisionStructure = useCallback(
    (canonicalConceptId: string | null, blindfolded: boolean) => {
      if (!canonicalConceptId) {
        setExamBlindfoldActive(false);
        return;
      }
      const concept = registryConcepts[canonicalConceptId];
      const bindings = concept?.meshBindings?.[gender] ?? [];
      const meshId = bindings.find((id) => Boolean(structures[id]));
      if (!meshId) return;
      const structure = structures[meshId];
      setExamBlindfoldActive(blindfolded);
      setLayerVisibility((prev) => ({ ...prev, [structure.system]: true }));
      if (structure.system === 'muscles') {
        const cat = classifyMuscularStructure(structure.id);
        setMuscleSubcategoryVisibility((prev) => (prev[cat] ? prev : { ...prev, [cat]: true }));
      }
      if (structure.system !== 'skin') {
        setLayerOpacity((prev) => (prev.skin >= 0.99 ? { ...prev, skin: 0.25 } : prev));
      }
      setIsolatedId(null);
      setSelectedId(structure.id);
      setSelectedSystem(structure.system);
      setSelectedAnchorWorld(null);
      setCameraFocusTarget({
        target: structure.center,
        distance: 0.55,
        nonce: Date.now(),
      });
    },
    [registryConcepts, gender, structures]
  );

  const handleExamCompleted = useCallback(
    (payload: { requestedSize: number; timed: boolean; score: ExamScoreBreakdown }) => {
      const missedSystems = Object.entries(payload.score.bySystem)
        .filter(([, st]) => st.incorrect + st.unanswered > 0)
        .map(([sys]) => sys);
      setLearningProgress((prev) =>
        recordExamAttempt(prev, {
          examId: `exam-${Date.now()}`,
          completedAt: new Date().toISOString(),
          requestedSize: payload.requestedSize,
          totalQuestions: payload.score.totalQuestions,
          correctCount: payload.score.correctCount,
          incorrectCount: payload.score.incorrectCount,
          unansweredCount: payload.score.unansweredCount,
          scorePercent: payload.score.scorePercent,
          timed: payload.timed,
          timeTakenSeconds: payload.score.timeTakenSeconds,
          missedSystems,
        })
      );
    },
    []
  );

  // Navigate to an authored canonical concept ONLY if a mesh exists in the active gender's model.
  // When a specific preferredMeshId has already been resolved (e.g., PR-11G ventricular parent),
  // use that exact mesh and never silently fall back to bindings[0].
  const handleNavigateToConcept = useCallback(
    (canonicalConceptId: string, preferredMeshId?: string | null) => {
      const concept = registryConcepts[canonicalConceptId];
      const bindings = concept?.meshBindings?.[gender] ?? [];
      if (preferredMeshId) {
        if (!bindings.includes(preferredMeshId) || !structures[preferredMeshId]) return;
        handleSelectFromSearch(structures[preferredMeshId]);
        return;
      }
      const meshId = bindings.find((id) => Boolean(structures[id]));
      if (!meshId) return;
      handleSelectFromSearch(structures[meshId]);
    },
    [registryConcepts, gender, structures, handleSelectFromSearch]
  );

  // Pick next guided authored structure available in the current gender's model
  const { availableNextConceptId, availableNextConceptName } = React.useMemo(() => {
    const authoredIds = Object.keys(explanationsMap).filter((cid) => {
      const bindings = registryConcepts[cid]?.meshBindings?.[gender] ?? [];
      return bindings.some((id) => Boolean(structures[id]));
    });
    if (authoredIds.length === 0) {
      return { availableNextConceptId: null, availableNextConceptName: null };
    }
    const idx = selectedCanonicalId ? authoredIds.indexOf(selectedCanonicalId) : -1;
    const nextCid = authoredIds[(idx + 1) % authoredIds.length];
    return {
      availableNextConceptId: nextCid,
      availableNextConceptName: explanationsMap[nextCid]?.preferredName ?? null,
    };
  }, [explanationsMap, registryConcepts, gender, structures, selectedCanonicalId]);

  // Build O(1) indexed relationship graph once on load
  const relationshipGraph = React.useMemo(
    () => buildRelationshipGraphIndex(relationshipsDb),
    [relationshipsDb]
  );

  const resolveConceptLabel = useCallback(
    (cid: string) =>
      explanationsMap[cid]?.preferredName ??
      registryConcepts[cid]?.preferredEnglishName ??
      cid.split(':').slice(1).join(' ').replace(/_/g, ' '),
    [explanationsMap, registryConcepts]
  );

  // Resolve exact active-gender mesh IDs for the currently highlighted related concept
  const relatedHighlightIds = React.useMemo(() => {
    const set = new Set<string>();
    if (!highlightedRelatedConceptId) return set;
    const bindings = registryConcepts[highlightedRelatedConceptId]?.meshBindings?.[gender] ?? [];
    for (const id of bindings) {
      if (structures[id]) set.add(id);
    }
    return set;
  }, [highlightedRelatedConceptId, registryConcepts, gender, structures]);

  const handleHighlightRelatedConcept = useCallback(
    (cid: string | null) => {
      setHighlightedRelatedConceptId(cid);
      if (!cid) return;
      const bindings = registryConcepts[cid]?.meshBindings?.[gender] ?? [];
      const meshId = bindings.find((id) => Boolean(structures[id]));
      if (!meshId) return;
      const st = structures[meshId];
      setLayerVisibility((prev) => (prev[st.system] ? prev : { ...prev, [st.system]: true }));
      if (st.system !== 'skin') {
        setLayerOpacity((prev) => (prev.skin >= 0.99 ? { ...prev, skin: 0.25 } : prev));
      }
    },
    [registryConcepts, gender, structures]
  );

  const handleFocusAndInspectRelated = useCallback(
    (cid: string) => {
      if (!originConceptId && selectedCanonicalId) {
        setOriginConceptId(selectedCanonicalId);
      }
      setHighlightedRelatedConceptId(null);
      handleNavigateToConcept(cid);
      setLearningPanelMode('relationships');
    },
    [originConceptId, selectedCanonicalId, handleNavigateToConcept]
  );

  const handleReturnToOriginalStructure = useCallback(() => {
    if (!originConceptId) return;
    const target = originConceptId;
    setOriginConceptId(null);
    setHighlightedRelatedConceptId(null);
    handleNavigateToConcept(target);
    setLearningPanelMode('relationships');
  }, [originConceptId, handleNavigateToConcept]);

  // Compute callout display name respecting strict Somali approval rules (only reviewed_somali)
  const calloutDisplayName = (() => {
    if (!selectedId) return '';
    const englishName =
      selectedRegistryRecord?.proposedDisplayName ?? selectedStructure?.name ?? selectedId;
    if (languageMode === 'so' && selectedRegistryRecord?.canonicalConceptId && somaliDb?.entries) {
      const entry = somaliDb.entries[selectedRegistryRecord.canonicalConceptId];
      if (
        entry?.status === 'reviewed_somali' &&
        entry.somaliDisplayName &&
        entry.reviewedBy &&
        entry.reviewedAt &&
        entry.evidenceRef
      ) {
        return entry.somaliDisplayName;
      }
    }
    return englishName;
  })();

  const closeAllFeaturePanels = useCallback(() => {
    setCurriculumOpen(false);
    setRevisionOpen(false);
    setExamModeOpen(false);
    setExamBlindfoldActive(false);
    setDissectionOpen(false);
    setSimulationsOpen(false);
    setCasesOpen(false);
    setAssessmentCentreOpen(false);
    setAccountPanelOpen(false);
    setRoleDashboardOpen(false);
  }, []);

  const activeNavDestination: PrimaryNavDestination = roleDashboardOpen
    ? 'role_workspace'
    : accountPanelOpen
      ? 'profile'
      : assessmentCentreOpen || examModeOpen || casesOpen
        ? 'assess'
        : curriculumOpen || dissectionOpen || simulationsOpen || revisionOpen
          ? 'learn'
          : homeOpen
            ? 'home'
            : 'explore';

  const handleSelectNavDestination = useCallback(
    (dest: PrimaryNavDestination) => {
      closeAllFeaturePanels();
      setLayersMobileOpen(false);
      if (dest === 'home') {
        setHomeOpen(true);
        navigateToRoute('home');
        setAppRoute('home');
      } else if (dest === 'explore') {
        setHomeOpen(false);
        navigateToRoute('anatomy_lab');
        setAppRoute('anatomy_lab');
      } else if (dest === 'learn') {
        setHomeOpen(false);
        setCurriculumOpen(true);
        if (resolvedAnatomicalContext?.layerSystem) {
          const targetLayer = resolvedAnatomicalContext.layerSystem;
          setLayerVisibility((prev) => (prev[targetLayer] ? prev : { ...prev, [targetLayer]: true }));
          if (targetLayer === 'muscles' && resolvedAnatomicalContext.meshId) {
            const cat = classifyMuscularStructure(resolvedAnatomicalContext.meshId);
            setMuscleSubcategoryVisibility((prev) => (prev[cat] ? prev : { ...prev, [cat]: true }));
          }
          if (targetLayer !== 'skin') {
            setLayerOpacity((prev) => (prev.skin >= 0.99 ? { ...prev, skin: 0.25 } : prev));
          }
        }
        navigateToRoute('learning');
        setAppRoute('learning');
      } else if (dest === 'assess') {
        setHomeOpen(false);
        setAssessmentCentreOpen(true);
        navigateToRoute('assessments');
        setAppRoute('assessments');
      } else if (dest === 'profile') {
        setHomeOpen(false);
        setAccountPanelOpen(true);
        navigateToRoute('account');
        setAppRoute('account');
      } else if (dest === 'role_workspace') {
        setHomeOpen(false);
        setRoleDashboardOpen(true);
      }
    },
    [closeAllFeaturePanels]
  );

  return (
    <div className="flex val-viewport-h w-full overflow-hidden bg-[var(--bg-app)] text-[var(--text-primary)]">
      <AppShellNav
        activeDestination={activeNavDestination}
        onSelectDestination={handleSelectNavDestination}
        userRole={auth.profile?.role ?? null}
        userDisplayName={auth.profile?.display_name ?? auth.user?.email ?? null}
        compactDesktop={activeNavDestination === 'explore'}
      />

      {activeNavDestination === 'explore' && (
        <LayerControls
          gender={gender}
          onGenderChange={handleGenderChange}
          languageMode={languageMode}
          onLanguageModeChange={setLanguageMode}
          layerVisibility={layerVisibility}
          onToggleLayer={handleToggleLayer}
          layerOpacity={layerOpacity}
          onOpacityChange={handleOpacityChange}
          muscleSubcategoryVisibility={muscleSubcategoryVisibility}
          onToggleMuscleSubcategory={handleToggleMuscleSubcategory}
          structures={structures}
          archivedIds={archivedIds}
          registryRecords={registryRecords}
          somaliDb={somaliDb}
          citations={citations}
          selectedId={selectedId}
          hiddenIds={hiddenIds}
          isolatedId={isolatedId}
          onSelectFromSearch={handleSelectFromSearch}
          onRestoreAllHidden={() => setHiddenIds(new Set())}
          onExitIsolation={() => setIsolatedId(null)}
          onResetCamera={handleResetCamera}
          onOpenAbout={() => setShowAbout(true)}
          onOpenReviewQueue={() => setShowReviewQueue(true)}
          mobileOpen={layersMobileOpen}
          onCloseMobile={() => setLayersMobileOpen(false)}
          desktopOpen={layersDesktopOpen}
        />
      )}

      <main className="relative flex-1 overflow-hidden val-stage-bg pb-14 lg:pb-0">
        {dbError && (
          <div
            role="alert"
            className="absolute left-4 top-4 z-30 rounded-lg border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] px-3 py-2 text-xs text-[var(--status-danger-text)] shadow-lg"
          >
            Failed to load anatomy terminology database: {dbError}
          </div>
        )}

        <AnatomyCanvas
          gender={gender}
          layerVisibility={layerVisibility}
          layerOpacity={layerOpacity}
          muscleSubcategoryVisibility={muscleSubcategoryVisibility}
          selectedId={selectedId}
          selectedSystem={selectedSystem}
          selectedAnchorWorld={selectedAnchorWorld}
          calloutDisplayName={calloutDisplayName}
          showCallout={showCallout}
          hideNamesForExam={examBlindfoldActive}
          clippingState={clippingState}
          dimSurrounding={dimSurrounding}
          relatedHighlightIds={relatedHighlightIds}
          hiddenIds={hiddenIds}
          isolatedId={isolatedId}
          structures={structures}
          bounds={db?.bounds ?? null}
          cameraFocusTarget={cameraFocusTarget}
          onSelect={handleSelectMesh}
          onBackgroundClick={handleClearSelection}
          onLayerLoadError={(_g, _sys, label) => offlineStatus.reportUnavailableModel(label)}
        />

        {/* Calm, Non-Disruptive Offline & Storage Recovery Strip (visible only when needed) */}
        {(offlineStatus.snapshot.networkState !== 'online' ||
          offlineStatus.snapshot.lastSaveState === 'save_failed' ||
          offlineStatus.snapshot.unavailableOfflineModels.length > 0) && (
          <div
            data-testid="offline-status-banner"
            role="status"
            aria-live="polite"
            className="pointer-events-auto absolute bottom-16 left-3 right-3 z-30 mx-auto max-w-xl rounded-xl border border-[var(--status-warning-border)] bg-[var(--bg-surface)]/95 px-3.5 py-2.5 text-xs text-[var(--text-primary)] shadow-lg backdrop-blur-md flex items-center justify-between gap-2 lg:bottom-4"
          >
            <div className="space-y-0.5">
              {offlineStatus.snapshot.networkState === 'offline' && (
                <div>
                  You are offline. Your saved learning content is still available.
                  {offlineStatus.snapshot.cloudSyncMessage
                    ? ` ${offlineStatus.snapshot.cloudSyncMessage}`
                    : ' Your progress is saved on this device.'}
                </div>
              )}
              {offlineStatus.snapshot.unavailableOfflineModels.length > 0 && (
                <div data-testid="offline-model-unavailable-msg" className="text-[var(--status-warning-text)] font-medium">
                  This anatomy model has not been downloaded yet:{' '}
                  {offlineStatus.snapshot.unavailableOfflineModels.join(', ')}.
                </div>
              )}
              {offlineStatus.snapshot.lastSaveState === 'save_failed' && (
                <div data-testid="local-save-error-msg" className="text-[var(--status-danger-text)] font-medium">
                  {offlineStatus.snapshot.lastSaveError}
                </div>
              )}
            </div>
            {offlineStatus.snapshot.unavailableOfflineModels.length > 0 && (
              <button
                type="button"
                onClick={offlineStatus.clearUnavailableModels}
                aria-label="Dismiss offline notice"
                className="min-h-[44px] rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] shrink-0"
              >
                Dismiss
              </button>
            )}
          </div>
        )}

        {/* Dedicated Premium Clinical Home Dashboard Overlay (keeps 3D canvas mounted underneath) */}
        {activeNavDestination === 'home' && (
          <div className="absolute inset-0 z-30">
            <HomeDashboard
              gender={gender}
              progress={learningProgress}
              userDisplayName={auth.profile?.display_name ?? auth.user?.email ?? null}
              userRole={auth.profile?.role ?? null}
              isOnline={pwa.capabilities.isOnline}
              onLaunchAtlas={(selectedGender) => {
                handleGenderChange(selectedGender);
                handleSelectNavDestination('explore');
              }}
              onOpenLearnTab={(tab) => {
                closeAllFeaturePanels();
                setHomeOpen(false);
                navigateToRoute('learning');
                setAppRoute('learning');
                if (tab === 'curriculum') setCurriculumOpen(true);
                else if (tab === 'dissection') setDissectionOpen(true);
                else if (tab === 'simulations') setSimulationsOpen(true);
                else if (tab === 'revision') setRevisionOpen(true);
              }}
              onOpenAssessTab={(tab) => {
                closeAllFeaturePanels();
                setHomeOpen(false);
                navigateToRoute('assessments');
                setAppRoute('assessments');
                if (tab === 'assessments') setAssessmentCentreOpen(true);
                else if (tab === 'exam') setExamModeOpen(true);
                else if (tab === 'cases') setCasesOpen(true);
              }}
              onOpenProfile={() => handleSelectNavDestination('profile')}
            />
          </div>
        )}

        {/* Contextual Learn Hub Sub-Navigation Bar */}
        {activeNavDestination === 'learn' && (
          <div
            data-testid="learn-hub-subbar"
            role="tablist"
            aria-label="Learn workspaces"
            className="pointer-events-auto absolute left-3 right-3 top-3 z-30 flex flex-wrap items-center gap-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)]/95 p-1.5 shadow-lg backdrop-blur-md"
          >
            <button
              type="button"
              role="tab"
              aria-selected={curriculumOpen}
              data-testid="open-curriculum-btn"
              onClick={() => {
                closeAllFeaturePanels();
                setCurriculumOpen(true);
              }}
              className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                curriculumOpen
                  ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                  : 'border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
              }`}
            >
              <BookMarked className="h-3.5 w-3.5" />
              Curriculum
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={dissectionOpen}
              data-testid="toggle-dissection-workspace-btn"
              onClick={() => {
                closeAllFeaturePanels();
                setDissectionOpen(true);
              }}
              className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                dissectionOpen
                  ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                  : 'border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
              }`}
            >
              <Compass className="h-3.5 w-3.5" />
              Dissection Lab
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={simulationsOpen}
              data-testid="toggle-simulations-btn"
              onClick={() => {
                closeAllFeaturePanels();
                setLaunchSimulationId(null);
                setReturnCaseFromSim(null);
                setSimulationsOpen(true);
              }}
              className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                simulationsOpen
                  ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                  : 'border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
              }`}
            >
              <Activity className="h-3.5 w-3.5" />
              Simulations
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={revisionOpen}
              data-testid="open-revision-btn"
              onClick={() => {
                closeAllFeaturePanels();
                setRevisionFocusConcepts(null);
                setRevisionOpen(true);
              }}
              className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                revisionOpen
                  ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                  : 'border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
              }`}
            >
              <Brain className="h-3.5 w-3.5" />
              Revision
            </button>
          </div>
        )}

        {/* Contextual Assess Hub Sub-Navigation Bar */}
        {activeNavDestination === 'assess' && (
          <div
            data-testid="assess-hub-subbar"
            role="tablist"
            aria-label="Assessment workspaces"
            className="pointer-events-auto absolute left-3 right-3 top-3 z-30 flex flex-wrap items-center gap-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)]/95 p-1.5 shadow-lg backdrop-blur-md"
          >
            <button
              type="button"
              role="tab"
              aria-selected={assessmentCentreOpen}
              data-testid="toggle-assessment-centre-btn"
              onClick={() => {
                closeAllFeaturePanels();
                setAssessmentCentreOpen(true);
              }}
              className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                assessmentCentreOpen
                  ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                  : 'border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
              }`}
            >
              <Award className="h-3.5 w-3.5" />
              Assessments &amp; Analytics
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={examModeOpen}
              data-testid="open-exam-mode-btn"
              onClick={() => {
                closeAllFeaturePanels();
                setExamModeOpen(true);
              }}
              className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                examModeOpen
                  ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                  : 'border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
              }`}
            >
              <GraduationCap className="h-3.5 w-3.5" />
              3D Exam Mode
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={casesOpen}
              data-testid="toggle-cases-btn"
              onClick={() => {
                closeAllFeaturePanels();
                setCasesOpen(true);
              }}
              className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                casesOpen
                  ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                  : 'border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
              }`}
            >
              <FileText className="h-3.5 w-3.5" />
              Clinical Cases
            </button>
          </div>
        )}

        {/* Clean Contextual 3D Explore Controls (No Global Nav Clutter!) */}
        {activeNavDestination === 'explore' && (
          <div
            data-testid="callout-controls-bar"
            className="pointer-events-auto absolute left-3 top-3 z-30 flex flex-wrap items-center gap-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)]/92 p-1.5 shadow-lg backdrop-blur-md"
          >
            <button
              type="button"
              data-testid="toggle-layers-drawer-btn"
              onClick={() => {
                if (typeof window !== 'undefined' && window.innerWidth < 1024) {
                  setLayersMobileOpen((v) => !v);
                } else {
                  setLayersDesktopOpen((v) => !v);
                }
              }}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-subtle)] px-3 py-1 text-xs font-medium text-[var(--text-primary)] transition hover:border-[var(--accent-border)]"
            >
              <Layers className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
              Layers
            </button>
            <AnatomyViewControls
              onSelectCameraPreset={handleSelectCameraPreset}
              onResetCamera={handleResetCamera}
              onApplySpatialPreset={handleApplySpatialPreset}
              dimSurrounding={dimSurrounding}
              onToggleDimSurrounding={() => setDimSurrounding((v) => !v)}
              onRestoreOriginalOpacity={() => setLayerOpacity(INITIAL_OPACITY)}
              onRestoreAllLayers={() => {
                setLayerVisibility(INITIAL_VISIBILITY);
                setHiddenIds(new Set());
                setIsolatedId(null);
              }}
              hasSelection={selectedId !== null}
            />
            <AnatomySectionalControls
              clipping={clippingState}
              onChangeClipping={setClippingState}
            />
            {selectedId && (
              <>
                <button
                  type="button"
                  data-testid="toggle-callout-btn"
                  onClick={() => setShowCallout((v) => !v)}
                  className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                    showCallout
                      ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                      : 'border-[var(--border-default)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]'
                  }`}
                >
                  <Tag className="h-3.5 w-3.5" />
                  {showCallout ? 'Hide Label' : 'Show Label'}
                </button>
                <button
                  type="button"
                  data-testid="toggle-explanation-btn"
                  onClick={() => {
                    if (!showExplanation) setLearningPanelMode('study');
                    setShowExplanation((v) => !v);
                  }}
                  className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                    showExplanation && learningPanelMode === 'study'
                      ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                      : 'border-[var(--border-default)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]'
                  }`}
                >
                  {showExplanation && learningPanelMode === 'study' ? (
                    <EyeOff className="h-3.5 w-3.5" />
                  ) : (
                    <BookOpen className="h-3.5 w-3.5" />
                  )}
                  {showExplanation && learningPanelMode === 'study'
                    ? 'Technical View'
                    : 'Study Guide'}
                </button>
              </>
            )}
            {(selectedId || isolatedId || hiddenIds.size > 0) && (
              <button
                type="button"
                data-testid="restore-model-btn"
                onClick={handleRestoreCompleteModel}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-subtle)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)] transition hover:border-[var(--accent-border)]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
            )}
          </div>
        )}

        {curriculumOpen && curriculumDb ? (
          <section
            data-testid="curriculum-drawer"
            aria-label="Anatomical Learning Pathways & Curriculum"
            className="pointer-events-auto absolute inset-3 top-14 z-40 flex flex-col overflow-hidden rounded-xl border border-slate-700/90 bg-slate-950/97 shadow-2xl backdrop-blur-xl sm:inset-4 sm:top-16"
          >
            <div className="flex items-center justify-between gap-2 border-b border-slate-800 px-4 py-2.5">
              <div className="flex items-center gap-2">
                <BookMarked className="h-4 w-4 text-cyan-400" />
                <span className="text-xs font-semibold text-slate-100">
                  Anatomical Learning Pathways &amp; Curriculum
                </span>
              </div>
              <button
                type="button"
                onClick={() => setCurriculumOpen(false)}
                aria-label="Close curriculum"
                className="rounded-lg border border-slate-800 bg-slate-900 p-1 text-slate-400 hover:border-slate-700 hover:text-slate-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4">
              {activePathway && activeCourse && activeModule && activeLesson ? (
                (() => {
                  const flat = activeCourse.modules.flatMap((m) =>
                    m.lessons.map((l) => ({ mod: m, lesson: l }))
                  );
                  const idx = flat.findIndex((x) => x.lesson.lessonId === activeLesson.lessonId);
                  return (
                    <AnatomyLessonView
                      course={activeCourse}
                      module={activeModule}
                      lesson={activeLesson}
                      gender={gender}
                      availableCanonicalIdsForGender={availableCanonicalIdsForGender}
                      explanationsMap={explanationsMap}
                      questionsById={questionsById}
                      progress={learningProgress}
                      prevLesson={idx > 0 ? flat[idx - 1] : null}
                      nextLesson={idx >= 0 && idx < flat.length - 1 ? flat[idx + 1] : null}
                      onBackToCourse={() => {
                        setActiveModule(null);
                        setActiveLesson(null);
                      }}
                      onSelectLesson={(m, l) =>
                        handleOpenCurriculumLesson(activePathway, activeCourse, m, l)
                      }
                      onOpenIn3DModel={(cid) => {
                        setCurriculumOpen(false);
                        handleNavigateToConcept(cid);
                      }}
                      onStartLessonRevision={(cids) => {
                        setCurriculumOpen(false);
                        setRevisionFocusConcepts(cids);
                        setRevisionOpen(true);
                      }}
                      onToggleLessonCompleted={handleToggleLessonCompleted}
                      onRecordAttempt={handleRecordAttempt}
                    />
                  );
                })()
              ) : activePathway && activeCourse ? (
                <AnatomyCourseDetail
                  pathway={activePathway}
                  course={activeCourse}
                  progress={learningProgress}
                  onBack={() => {
                    setActivePathway(null);
                    setActiveCourse(null);
                  }}
                  onOpenLesson={(m, l) =>
                    handleOpenCurriculumLesson(activePathway, activeCourse, m, l)
                  }
                  onStartCourseAssessment={() => {
                    setCurriculumOpen(false);
                    setExamModeOpen(true);
                  }}
                />
              ) : (
                <AnatomyCurriculumDashboard
                  curriculum={curriculumDb}
                  progress={learningProgress}
                  selectedContext={resolvedAnatomicalContext}
                  onSelectCourse={(pw, crs) => {
                    setActivePathway(pw);
                    setActiveCourse(crs);
                  }}
                  onOpenLesson={(pw, crs, mod, lsn) =>
                    handleOpenCurriculumLesson(pw, crs, mod, lsn)
                  }
                  onOpenIn3DModel={(cid, meshId) => {
                    setCurriculumOpen(false);
                    handleNavigateToConcept(cid, meshId);
                  }}
                  onClearSelectedContext={handleClearSelection}
                  onContinueLearning={handleContinueLearning}
                />
              )}
            </div>
          </section>
        ) : revisionOpen ? (
          <AnatomyRevisionDashboard
            progress={learningProgress}
            explanations={explanationsMap}
            curriculum={curriculumDb}
            questionIdToConceptId={questionIdToConceptId}
            gender={gender}
            availableCanonicalIdsForGender={availableCanonicalIdsForGender}
            initialFocusConceptIds={revisionFocusConcepts}
            onRateConcept={handleRateRevisionConcept}
            onFocusRevisionStructure={handleFocusRevisionStructure}
            onOpenIn3DModel={(cid) => {
              setRevisionOpen(false);
              setExamBlindfoldActive(false);
              handleNavigateToConcept(cid);
            }}
            onOpenLessonRef={(ref) => {
              setRevisionOpen(false);
              setExamBlindfoldActive(false);
              handleContinueLearning(ref);
              setCurriculumOpen(true);
            }}
            onClose={() => {
              setRevisionOpen(false);
              setExamBlindfoldActive(false);
            }}
          />
        ) : examModeOpen ? (
          <AnatomyExamMode
            questionsBank={assessmentBank}
            availableCanonicalIdsForGender={availableCanonicalIdsForGender}
            selectedContext={resolvedAnatomicalContext}
            onFocusQuestionStructure={handleFocusExamStructure}
            onInspectMistakeStructure={(cid) => {
              setExamModeOpen(false);
              setExamBlindfoldActive(false);
              handleNavigateToConcept(cid);
            }}
            onExamCompleted={handleExamCompleted}
            onClose={() => {
              setExamModeOpen(false);
              setExamBlindfoldActive(false);
            }}
          />
        ) : null}
      </main>

      {dissectionOpen && !examModeOpen && !revisionOpen && !curriculumOpen && (
        <AnatomyDissectionWorkspace
          dissectionDb={dissectionDb}
          relationshipsDb={relationshipsDb}
          gender={gender}
          layerVisibility={layerVisibility}
          layerOpacity={layerOpacity}
          selectedCanonicalConceptId={selectedRegistryRecord?.canonicalConceptId ?? null}
          availableCanonicalIdsForGender={availableCanonicalIdsForGender}
          dissectionProgressByLesson={learningProgress.dissectionProgressByLesson ?? {}}
          exploredRegionIds={learningProgress.exploredRegionIds ?? []}
          resolveConceptLabel={resolveConceptLabel}
          onToggleSystemVisibility={handleToggleLayer}
          onSetLayerVisibility={setLayerVisibility}
          onSetLayerOpacity={setLayerOpacity}
          onSetSystemOpacity={handleOpacityChange}
          onRestoreAllLayers={() => {
            setLayerVisibility(INITIAL_VISIBILITY);
            setLayerOpacity(INITIAL_OPACITY);
            setHiddenIds(new Set());
            setIsolatedId(null);
          }}
          onResetVisualState={() => {
            setLayerVisibility(INITIAL_VISIBILITY);
            setLayerOpacity(INITIAL_OPACITY);
            setHiddenIds(new Set());
            setIsolatedId(null);
            setHighlightedRelatedConceptId(null);
            setDimSurrounding(false);
          }}
          onFocusCameraPreset={(preset) =>
            setCameraFocusTarget({
              target: preset.target,
              distance: preset.distance,
              direction: preset.direction,
              nonce: Date.now(),
            })
          }
          onHighlightRelatedConcept={handleHighlightRelatedConcept}
          onRevealExplanation={(cid) => {
            handleNavigateToConcept(cid);
            setLearningPanelMode('study');
            setShowExplanation(true);
          }}
          onRecordRegionExplored={(regionId) => {
            setLearningProgress((prev) => {
              const next = recordRegionExplored(prev, regionId);
              if (!auth.user) saveLearningProgress(next);
              return next;
            });
          }}
          onRecordStepProgress={(lessonId, regionId, stepId, totalSteps, options) => {
            setLearningProgress((prev) => {
              const next = recordDissectionLessonStep(
                prev,
                lessonId,
                regionId,
                stepId,
                totalSteps,
                options
              );
              if (!auth.user) saveLearningProgress(next);
              return next;
            });
          }}
          onClose={() => {
            setDissectionOpen(false);
            setHighlightedRelatedConceptId(null);
          }}
        />
      )}

      {simulationsOpen && !examModeOpen && !revisionOpen && !curriculumOpen && !dissectionOpen && !casesOpen && (
        <AnatomySimulationDashboard
          simulationsDb={simulationsDb}
          gender={gender}
          initialSimulationId={launchSimulationId}
          returnToCaseLabel={returnCaseFromSim?.title ?? null}
          onReturnToCase={
            returnCaseFromSim
              ? () => {
                  setSimulationsOpen(false);
                  setActiveCase(returnCaseFromSim);
                  setCasesOpen(true);
                  setReturnCaseFromSim(null);
                  setLaunchSimulationId(null);
                }
              : undefined
          }
          availableCanonicalIdsForGender={availableCanonicalIdsForGender}
          simulationProgressById={learningProgress.simulationProgressById ?? {}}
          resolveConceptLabel={resolveConceptLabel}
          onApplySystemVisibility={(vis) => {
            setLayerVisibility((prev) => ({ ...prev, ...vis }));
          }}
          onHighlightStructure={handleHighlightRelatedConcept}
          onInspectStructure={(cid) => {
            handleNavigateToConcept(cid);
            setLearningPanelMode('study');
            setShowExplanation(true);
          }}
          onRecordStepExplored={(simId, sys, stepId, totalSteps) => {
            setLearningProgress((prev) => {
              const next = recordSimulationStepExplored(prev, simId, sys, stepId, totalSteps);
              if (!auth.user) saveLearningProgress(next);
              return next;
            });
          }}
          onClose={() => {
            setSimulationsOpen(false);
            setLaunchSimulationId(null);
            setReturnCaseFromSim(null);
            setHighlightedRelatedConceptId(null);
          }}
        />
      )}

      {casesOpen && !examModeOpen && !revisionOpen && !curriculumOpen && !dissectionOpen && !simulationsOpen && (
        activeCase ? (
          <AnatomyCaseWorkspace
            caseDef={activeCase}
            simulationsDb={simulationsDb}
            gender={gender}
            availableCanonicalIdsForGender={availableCanonicalIdsForGender}
            progressRecord={learningProgress.caseProgressById?.[activeCase.caseId]}
            resolveConceptLabel={resolveConceptLabel}
            onHighlightStructure={handleHighlightRelatedConcept}
            onInspectStructure={(cid) => {
              handleNavigateToConcept(cid);
              setLearningPanelMode('study');
              setShowExplanation(true);
            }}
            onLaunchSimulation={(simId) => {
              setReturnCaseFromSim(activeCase);
              setLaunchSimulationId(simId);
              setCasesOpen(false);
              setSimulationsOpen(true);
            }}
            onRecordSectionProgress={(sectionId, markCompleted) => {
              setLearningProgress((prev) => {
                const next = recordCaseSectionProgress(
                  prev,
                  activeCase.caseId,
                  activeCase.anatomicalSystem,
                  sectionId,
                  activeCase.caseSections.length,
                  markCompleted
                );
                if (!auth.user) saveLearningProgress(next);
                return next;
              });
            }}
            onRecordQuestionAnswered={(sectionId, questionId, isCorrect) => {
              setLearningProgress((prev) => {
                const next = recordCaseQuestionAnswered(
                  prev,
                  activeCase.caseId,
                  activeCase.anatomicalSystem,
                  sectionId,
                  questionId,
                  isCorrect
                );
                if (!auth.user) saveLearningProgress(next);
                return next;
              });
            }}
            onRestartCase={() => {
              setLearningProgress((prev) => {
                const next = resetCaseProgress(prev, activeCase.caseId);
                if (!auth.user) saveLearningProgress(next);
                return next;
              });
            }}
            onBackToLibrary={() => {
              setActiveCase(null);
              setHighlightedRelatedConceptId(null);
            }}
            onClose={() => {
              setCasesOpen(false);
              setActiveCase(null);
              setHighlightedRelatedConceptId(null);
            }}
          />
        ) : (
          <AnatomyCaseDashboard
            casesDb={casesDb}
            caseProgressById={learningProgress.caseProgressById ?? {}}
            onOpenCase={(c) => {
              setActiveCase(c);
              setLearningProgress((prev) => {
                const next = recordCaseSectionProgress(
                  prev,
                  c.caseId,
                  c.anatomicalSystem,
                  c.caseSections[0]?.sectionId ?? '',
                  c.caseSections.length,
                  false
                );
                if (!auth.user) saveLearningProgress(next);
                return next;
              });
            }}
            onClose={() => setCasesOpen(false)}
          />
        )
      )}

      {assessmentCentreOpen && !examModeOpen && !revisionOpen && !curriculumOpen && !dissectionOpen && !simulationsOpen && !casesOpen && (
        <AnatomyAssessmentDashboard
          assessments={structuredAssessments}
          questionBank={questionBankDb}
          casesDb={casesDb}
          simulationsDb={simulationsDb}
          progress={learningProgress}
          selectedContext={resolvedAnatomicalContext}
          onClearSelectedContext={handleClearSelection}
          onRecordAttempt={(attempt) => {
            setLearningProgress((prev) => {
              const next = recordStructuredAssessmentAttempt(prev, attempt);
              if (!auth.user) saveLearningProgress(next);
              return next;
            });
          }}
          onDismissRecommendation={(recId) => {
            setLearningProgress((prev) => {
              const next = dismissAdaptiveRecommendation(prev, recId);
              if (!auth.user) saveLearningProgress(next);
              return next;
            });
          }}
          onToggleStudyPlanTarget={(targetId) => {
            setLearningProgress((prev) => {
              const next = toggleStudyPlanItemCompleted(prev, targetId);
              if (!auth.user) saveLearningProgress(next);
              return next;
            });
          }}
          onNavigateModule={(target) => {
            setAssessmentCentreOpen(false);
            if (target === 'cases') setCasesOpen(true);
            else if (target === 'simulations') setSimulationsOpen(true);
            else if (target === 'revision') setRevisionOpen(true);
          }}
          onClose={() => setAssessmentCentreOpen(false)}
        />
      )}

      {appRoute === 'not_found' && (
        <div
          role="status"
          data-testid="unknown-route-banner"
          className="fixed bottom-16 lg:bottom-4 left-1/2 -translate-x-1/2 z-50 rounded-xl border border-[var(--status-warning-border)] bg-[var(--bg-surface)]/95 px-4 py-2.5 text-xs text-[var(--text-primary)] shadow-xl backdrop-blur-md flex items-center gap-3"
        >
          <span>Unknown route — showing anonymous 3D Anatomy Lab.</span>
          <button
            type="button"
            onClick={() => {
              navigateToRoute('anatomy_lab');
              setAppRoute('anatomy_lab');
            }}
            className="min-h-[44px] rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3 py-2 text-xs font-semibold text-[var(--accent-text)] transition hover:brightness-105 shrink-0"
          >
            Go to Anatomy Lab
          </button>
        </div>
      )}

      {roleDashboardOpen && auth.user && (
        <RolePlatformDashboard
          progress={learningProgress}
          onOpenModule={(target) => {
            setRoleDashboardOpen(false);
            if (target === 'curriculum') setCurriculumOpen(true);
            else if (target === 'assessments') setAssessmentCentreOpen(true);
            else if (target === 'cases') setCasesOpen(true);
            else if (target === 'simulations') setSimulationsOpen(true);
            else if (target === 'dissection') setDissectionOpen(true);
          }}
          onClose={() => setRoleDashboardOpen(false)}
        />
      )}

      {accountPanelOpen && !roleDashboardOpen && !examModeOpen && !revisionOpen && !curriculumOpen && !dissectionOpen && !simulationsOpen && !casesOpen && !assessmentCentreOpen && (
        <AccountBackupPanel
          route={appRoute === 'sign_in' || appRoute === 'register' ? appRoute : 'account'}
          progress={learningProgress}
          diagnostics={storageDiagnostics}
          syncStatus={syncStatus}
          lastSyncedAt={lastSyncedAt}
          pendingOutboxCount={pendingOutboxCount}
          pendingMigrationPreview={pendingMigrationPreview}
          onConfirmAnonymousMigration={async () => {
            if (!auth.user) return;
            const targetUserId = auth.user.id;
            setSyncStatus('syncing');
            const anonProg = await storageAdapter.readProgress('anonymous');
            const res = await migrateAnonymousProgressToAccount(
              targetUserId,
              auth.profile?.institution_id ?? null,
              anonProg,
              { getCurrentUserId: () => activeUserIdRef.current }
            );
            if (activeUserIdRef.current !== targetUserId || res.aborted) return;
            setLearningProgress(res.mergedProgress);
            setSyncStatus(res.syncStatus);
            if (res.ok) setPendingMigrationPreview(null);
          }}
          onDismissAnonymousMigration={() => setPendingMigrationPreview(null)}
          onSyncNow={async () => {
            if (!auth.user) return;
            await runDurableOutboxSync(true);
          }}
          onNavigateRoute={(r) => {
            navigateToRoute(r);
            setAppRoute(r);
            if (r === 'anatomy_lab') setAccountPanelOpen(false);
          }}
          onOpenRoleDashboard={() => {
            setAccountPanelOpen(false);
            setRoleDashboardOpen(true);
          }}
          onApplyImportedProgress={(merged) => {
            setLearningProgress(merged);
            if (!auth.user) saveLearningProgress(merged);
            void storageAdapter.writeProgress(merged, getUserScopeId(auth.user?.id));
          }}
          pwaCapabilities={pwa.capabilities}
          pwaInstallStatus={pwa.installStatus}
          canPromptInstall={pwa.canPromptInstall}
          onTriggerInstall={pwa.triggerInstallPrompt}
          onDismissInstall={pwa.dismissInstallBanner}
          swStatus={sw.status}
          swError={sw.error}
          cacheDiagnostics={sw.diagnostics}
          onApplySwUpdate={sw.applyWaitingUpdate}
          onRefreshCacheDiagnostics={sw.refreshDiagnostics}
          onClearAnatomyCaches={sw.clearAnatomyAssetCaches}
          onClose={() => {
            setAccountPanelOpen(false);
            navigateToRoute('anatomy_lab');
            setAppRoute('anatomy_lab');
          }}
        />
      )}

      {activeNavDestination === 'explore' && selectedId !== null && !examBlindfoldActive && !dissectionOpen && !simulationsOpen && !casesOpen && !assessmentCentreOpen && !accountPanelOpen && !roleDashboardOpen && (
        <StructureInspector
          gender={gender}
          languageMode={languageMode}
          selectedId={selectedId}
          selectedSystem={selectedSystem}
          structure={selectedStructure}
          registryRecord={selectedRegistryRecord}
          explanationRecord={selectedExplanationRecord}
          questionForConcept={selectedQuestion}
          relationshipGraph={relationshipGraph}
          availableCanonicalIdsForGender={availableCanonicalIdsForGender}
          highlightedRelatedConceptId={highlightedRelatedConceptId}
          originConceptId={originConceptId}
          resolveConceptLabel={resolveConceptLabel}
          somaliDb={somaliDb}
          somaliLoadError={somaliLoadError}
          citations={citations}
          progress={learningProgress}
          isHidden={selectedId ? hiddenIds.has(selectedId) : false}
          isIsolated={selectedId !== null && isolatedId === selectedId}
          showCallout={showCallout}
          availableNextConceptId={availableNextConceptId}
          availableNextConceptName={availableNextConceptName}
          onClose={handleClearSelection}
          onToggleHide={handleToggleHide}
          onToggleIsolate={handleToggleIsolate}
          onFocusStructure={handleFocusStructure}
          onToggleCallout={() => setShowCallout((v) => !v)}
          onToggleSectionCompleted={handleToggleSectionCompleted}
          onRecordAttempt={handleRecordAttempt}
          onHighlightRelatedConcept={handleHighlightRelatedConcept}
          onFocusAndInspectRelated={handleFocusAndInspectRelated}
          onReturnToOriginal={handleReturnToOriginalStructure}
          onNavigateToConcept={handleNavigateToConcept}
        />
      )}

      {showAbout && <AboutPage onClose={() => setShowAbout(false)} />}
      {showReviewQueue && (
        <SomaliReviewModal
          citations={citations}
          onClose={() => setShowReviewQueue(false)}
        />
      )}
    </div>
  );
};

export default App;

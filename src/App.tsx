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
import { ClinicalInspector } from './components/ClinicalInspector';
import { AboutPage } from './components/AboutPage';
import { SomaliReviewModal } from './components/SomaliReviewModal';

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
  const [db, setDb] = useState<AnatomyDatabase | null>(null);
  const [archivedIds, setArchivedIds] = useState<Set<string>>(() => new Set());
  const [registryRecords, setRegistryRecords] = useState<Record<string, TerminologyRegistryRecord>>({});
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
  const [hiddenIds, setHiddenIds] = useState<Set<string>>(() => new Set());
  const [isolatedId, setIsolatedId] = useState<string | null>(null);
  const [cameraFocusTarget, setCameraFocusTarget] = useState<{
    target: [number, number, number];
    distance?: number;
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
    return () => {
      active = false;
    };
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

  const handleGenderChange = useCallback((nextGender: Gender) => {
    setGender(nextGender);
    setSelectedId(null);
    setSelectedSystem(null);
    setIsolatedId(null);
    setHiddenIds(new Set());
  }, []);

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

  const handleSelectMesh = useCallback((id: string, system: SystemKey) => {
    setSelectedId(id);
    setSelectedSystem(system);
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

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-slate-950 text-slate-100">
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
      />

      <main className="relative flex-1 overflow-hidden">
        {dbError && (
          <div className="absolute left-4 top-4 z-30 rounded-lg border border-red-500/40 bg-red-950/90 px-3 py-2 text-xs text-red-200">
            Failed to load anatomy terminology database: {dbError}
          </div>
        )}

        <AnatomyCanvas
          gender={gender}
          layerVisibility={layerVisibility}
          layerOpacity={layerOpacity}
          muscleSubcategoryVisibility={muscleSubcategoryVisibility}
          selectedId={selectedId}
          hiddenIds={hiddenIds}
          isolatedId={isolatedId}
          structures={structures}
          bounds={db?.bounds ?? null}
          cameraFocusTarget={cameraFocusTarget}
          onSelect={handleSelectMesh}
          onBackgroundClick={() => setSelectedId(null)}
        />
      </main>

      <ClinicalInspector
        gender={gender}
        languageMode={languageMode}
        selectedId={selectedId}
        selectedSystem={selectedSystem}
        structure={selectedStructure}
        registryRecord={selectedId ? registryRecords[selectedId] ?? null : null}
        somaliDb={somaliDb}
        somaliLoadError={somaliLoadError}
        citations={citations}
        isHidden={selectedId ? hiddenIds.has(selectedId) : false}
        isIsolated={selectedId !== null && isolatedId === selectedId}
        onClose={() => setSelectedId(null)}
        onToggleHide={handleToggleHide}
        onToggleIsolate={handleToggleIsolate}
        onFocusStructure={handleFocusStructure}
      />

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

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Columns2,
  FileUp,
  Info,
  Layers,
  RotateCcw,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  getAssetConfig,
  getMarrowContextAssetConfig,
  MARROW_LO_MODEL_URLS,
} from '@/assets/anatomy';
import {
  COMPARATIVE_ANATOMY_NOTES,
  SEX_SCOPE_LABELS,
} from '@/features/anatomy/data';
import {
  getMarrowSharedCanonicalIds,
  releaseAnatomyAsset,
  resolveDuFemaleStructure,
  resolveMarrowStructure,
  resolveMuscularStructure,
  resolveSkeletalStructure,
} from '@/features/anatomy/services';
import type {
  ActiveAnatomyModelSource,
  AnatomicalAssetConfig,
  AnatomicalLayer,
  AnatomicalSystemId,
  CameraActionCommand,
  CameraFocusTarget,
  CameraViewPreset,
  MuscleGroupId,
  SelectedMeshTelemetry,
} from '@/features/anatomy/types';
import { AnatomyViewer, type ExtraSystemLayerMount } from './AnatomyViewer';

export interface AnatomyComparisonViewProps {
  readonly systemId: AnatomicalSystemId;
  readonly systemLabel: string;
  readonly maleConfig: AnatomicalAssetConfig | null;
  readonly femaleConfig: AnatomicalAssetConfig | null;
  readonly layers: readonly AnatomicalLayer[];
  readonly hiddenMuscleGroups: readonly MuscleGroupId[];
  readonly maleSelectedMesh: SelectedMeshTelemetry | null;
  readonly femaleSelectedMesh: SelectedMeshTelemetry | null;
  readonly femaleLocalUpload: ActiveAnatomyModelSource | null;
  readonly onSelectMaleMesh: (telemetry: SelectedMeshTelemetry) => void;
  readonly onClearMaleSelection: () => void;
  readonly onSelectFemaleMesh: (telemetry: SelectedMeshTelemetry) => void;
  readonly onClearFemaleSelection: () => void;
  readonly onRequestFemaleUpload: () => void;
  readonly onClearFemaleUpload: () => void;
  readonly onSwitchSystem: (systemId: AnatomicalSystemId) => void;
  readonly onExitCompare: () => void;
}

const FALLBACK_CAMERA: CameraFocusTarget = {
  position: [0, 0.96, 3.15],
  target: [0, 0.88, 0],
  minDistance: 0.35,
  maxDistance: 7.5,
};

const EMPTY_HIDDEN_MESHES: readonly string[] = [];
const NOOP = () => undefined;

const PRESETS: readonly { readonly id: CameraViewPreset; readonly label: string }[] =
  [
    { id: 'anterior', label: 'Ant' },
    { id: 'posterior', label: 'Post' },
    { id: 'lateral-left', label: 'Left' },
    { id: 'lateral-right', label: 'Right' },
  ];

type MarrowCompareSystemId = 'organs' | 'nervous' | 'ligaments' | 'integumentary';

const MARROW_COMPARE_SYSTEMS: readonly {
  readonly id: AnatomicalSystemId;
  readonly label: string;
}[] = [
  { id: 'skeletal', label: 'Skeletal' },
  { id: 'muscular', label: 'Muscular' },
  { id: 'organs', label: 'Organs' },
  { id: 'nervous', label: 'Nervous' },
  { id: 'ligaments', label: 'Ligaments' },
  { id: 'integumentary', label: 'Skin' },
];

function isMarrowCompareSystemId(
  id: AnatomicalSystemId,
): id is MarrowCompareSystemId {
  return (
    id === 'organs' ||
    id === 'nervous' ||
    id === 'ligaments' ||
    id === 'integumentary'
  );
}

const MARROW_COMPARE_URLS_BY_SYSTEM: Readonly<
  Record<MarrowCompareSystemId, readonly string[]>
> = {
  organs: [
    MARROW_LO_MODEL_URLS.maleOrgans,
    MARROW_LO_MODEL_URLS.maleLymphoid,
    MARROW_LO_MODEL_URLS.femaleOrgans,
  ],
  nervous: [
    MARROW_LO_MODEL_URLS.maleNervous,
    MARROW_LO_MODEL_URLS.femaleNervous,
  ],
  ligaments: [
    MARROW_LO_MODEL_URLS.maleLigaments,
    MARROW_LO_MODEL_URLS.femaleLigaments,
  ],
  integumentary: [
    MARROW_LO_MODEL_URLS.maleSkin,
    MARROW_LO_MODEL_URLS.femaleSkin,
  ],
};

const MARROW_COMPARE_COVERAGE_INFO: Readonly<
  Record<
    MarrowCompareSystemId,
    {
      readonly maleScope: string;
      readonly femaleScope: string;
      readonly femaleHudBadge: string;
      readonly availabilityNote: string;
    }
  >
> = {
  organs: {
    maleScope:
      'organs.lo (38) + lymphoid.lo (21) = 59 meshes (viscera, male reproductive, spleen, thymus, tonsils, regional lymph nodes; heart excluded).',
    femaleScope:
      'female-organs.lo = 32 meshes (viscera, uterus/ovaries/mammary glands, spleen, thymus, tonsils; heart & lymph node chains excluded).',
    femaleHudBadge: 'Viscera + Female Reproductive',
    availabilityNote:
      'Verified cross-sex canonical matching covers shared visceral and lymphoid structures only. Sex-specific reproductive organs and male-only digestive/lymphatic meshes are marked unavailable on the opposite side.',
  },
  nervous: {
    maleScope:
      'nervous.lo = 106 meshes (brain, spinal cord, cranial nerves, and major peripheral upper/lower limb nerves).',
    femaleScope:
      'female-nervous.lo = 37 meshes (central nervous system only: cerebrum, cerebellum, brainstem, spinal cord segments, meninges).',
    femaleHudBadge: 'CNS Only · No Peripheral Nerves',
    availabilityNote:
      'Only verified central nervous system canonical IDs match across sexes. Male peripheral limb nerves have no female equivalent in the bundled HuBMAP/Marrow female asset.',
  },
  ligaments: {
    maleScope:
      'ligaments.lo = 46 meshes (spinal, pelvic, shoulder, elbow, hip, knee, and ankle ligaments).',
    femaleScope:
      'female-ligaments.lo = 10 meshes (bilateral knee cruciate/collateral ligaments, menisci, and lower-limb joint capsule structures only).',
    femaleHudBadge: 'Knee Ligaments & Menisci Only',
    availabilityNote:
      'Only verified bilateral knee ligament and meniscus canonical IDs match across sexes. Upper-body, spinal, pelvic, and ankle ligaments are absent from the female Marrow asset.',
  },
  integumentary: {
    maleScope: 'skin.lo = 3 meshes (whole-body outer skin shell, hair, eyes).',
    femaleScope: 'female-skin.lo = 1 mesh (whole-body outer skin shell).',
    femaleHudBadge: 'Whole-Body Shell (1 Mesh)',
    availabilityNote:
      'Whole-body surface envelope comparison in native standing Marrow coordinate frames (scale 1.0, origin [0,0,0]).',
  },
};

interface ResolvedCompareLabel {
  readonly canonicalId: string;
  readonly label: string;
  readonly source: 'marrow' | 'du' | 'muscular' | 'skeletal';
  readonly systemId?: AnatomicalSystemId;
}

function resolveCanonicalLabel(
  mesh: SelectedMeshTelemetry | null,
): ResolvedCompareLabel | null {
  if (!mesh) return null;
  const marrowEntry = resolveMarrowStructure(mesh.meshNodeName);
  if (marrowEntry) {
    return {
      canonicalId: marrowEntry.canonicalId,
      label: marrowEntry.displayNameWithSide,
      source: 'marrow',
      systemId: marrowEntry.systemId,
    };
  }
  const duEntry = resolveDuFemaleStructure(mesh.meshNodeName);
  if (duEntry) {
    return {
      canonicalId: duEntry.canonicalId,
      label: duEntry.displayNameWithSide,
      source: 'du',
      systemId: 'muscular',
    };
  }
  const muscle = resolveMuscularStructure(mesh.meshNodeName, 'en');
  if (muscle) {
    return {
      canonicalId: muscle.regionKey,
      label: muscle.officialNameWithSide,
      source: 'muscular',
      systemId: 'muscular',
    };
  }
  const bone = resolveSkeletalStructure(mesh.meshNodeName, 'en');
  return {
    canonicalId: bone.glbId,
    label: bone.officialNameWithSide,
    source: 'skeletal',
    systemId: 'skeletal',
  };
}

/**
 * Side-by-side Comparative Anatomy workspace with independent camera controls,
 * independent structure selection, consistent 1.75 m anatomical scale/orientation,
 * graceful handling of pending female assets, and verified comparative education notes.
 */
export function AnatomyComparisonView({
  systemId,
  systemLabel,
  maleConfig,
  femaleConfig,
  layers,
  hiddenMuscleGroups,
  maleSelectedMesh,
  femaleSelectedMesh,
  femaleLocalUpload,
  onSelectMaleMesh,
  onClearMaleSelection,
  onSelectFemaleMesh,
  onClearFemaleSelection,
  onRequestFemaleUpload,
  onClearFemaleUpload,
  onSwitchSystem,
  onExitCompare,
}: AnatomyComparisonViewProps) {
  // Independent camera state for Male (left) and Female (right) panes
  const [malePreset, setMalePreset] = useState<CameraViewPreset>('anterior');
  const [malePresetVersion, setMalePresetVersion] = useState(0);
  const [maleCommand, setMaleCommand] = useState<CameraActionCommand | null>(
    null,
  );
  const [maleLoading, setMaleLoading] = useState(
    Boolean(maleConfig?.assetPath),
  );

  const [femalePreset, setFemalePreset] =
    useState<CameraViewPreset>('anterior');
  const [femalePresetVersion, setFemalePresetVersion] = useState(0);
  const [femaleCommand, setFemaleCommand] =
    useState<CameraActionCommand | null>(null);
  const [femaleLoading, setFemaleLoading] = useState(
    Boolean(femaleLocalUpload?.url ?? femaleConfig?.assetPath),
  );

  const isMarrowCompare = isMarrowCompareSystemId(systemId);
  const supportsContextSkeleton =
    systemId === 'organs' || systemId === 'nervous' || systemId === 'ligaments';

  // Optional translucent skeletal reference for internal Marrow systems (strictly native frames)
  const [showContextSkeleton, setShowContextSkeleton] = useState(true);

  const maleCompareMounts: readonly ExtraSystemLayerMount[] = useMemo(() => {
    if (!isMarrowCompare) return [];
    const mounts: ExtraSystemLayerMount[] = [];

    if (supportsContextSkeleton && showContextSkeleton) {
      const maleSkelCfg = getAssetConfig('skeletal', 'male');
      if (maleSkelCfg?.assetPath) {
        mounts.push({
          id: 'compare-male-skel-context',
          config: maleSkelCfg,
          opacity: 0.2,
          releaseOnUnmount: false,
        });
      }
    }

    if (systemId === 'organs') {
      const organsCfg = getAssetConfig('organs', 'male');
      if (organsCfg?.assetPath) {
        mounts.push({
          id: 'compare-male-organs',
          config: organsCfg,
          opacity: 1,
          releaseOnUnmount: false,
        });
      }
      const lymphoidSub = organsCfg?.subLayerAssetPaths?.find(
        (sub) => sub.id === 'lymphoid-male',
      );
      if (organsCfg && lymphoidSub) {
        mounts.push({
          id: 'compare-male-lymphoid',
          config: {
            ...organsCfg,
            id: 'lymphoid-male',
            systemId: 'lymphatic',
            assetPath: lymphoidSub.assetPath,
            meshCount: lymphoidSub.nodeCount ?? 21,
            sha256: lymphoidSub.sha256,
          },
          sourceUrlOverride: lymphoidSub.assetPath,
          opacity: 1,
          releaseOnUnmount: false,
        });
      }
    } else if (maleConfig?.assetPath) {
      mounts.push({
        id: `compare-male-${systemId}`,
        config: maleConfig,
        opacity: 1,
        releaseOnUnmount: false,
      });
    }

    return mounts;
  }, [
    isMarrowCompare,
    maleConfig,
    showContextSkeleton,
    supportsContextSkeleton,
    systemId,
  ]);

  const femaleCompareMounts: readonly ExtraSystemLayerMount[] = useMemo(() => {
    if (!isMarrowCompare || femaleLocalUpload) return [];
    const mounts: ExtraSystemLayerMount[] = [];

    if (supportsContextSkeleton && showContextSkeleton) {
      const femaleSkelCtxCfg = getMarrowContextAssetConfig(
        'skeletal-female-marrow-context',
      );
      if (femaleSkelCtxCfg?.assetPath) {
        mounts.push({
          id: 'compare-female-skel-context',
          config: femaleSkelCtxCfg,
          opacity: 0.22,
          releaseOnUnmount: false,
        });
      }
    }

    if (femaleConfig?.assetPath) {
      mounts.push({
        id: `compare-female-${systemId}`,
        config: femaleConfig,
        opacity: 1,
        releaseOnUnmount: false,
      });
    }

    return mounts;
  }, [
    femaleConfig,
    femaleLocalUpload,
    isMarrowCompare,
    showContextSkeleton,
    supportsContextSkeleton,
    systemId,
  ]);

  const sharedCanonicalIds = useMemo(
    () => (isMarrowCompare ? getMarrowSharedCanonicalIds(systemId) : []),
    [isMarrowCompare, systemId],
  );
  const sharedCanonicalSet = useMemo(
    () => new Set(sharedCanonicalIds),
    [sharedCanonicalIds],
  );

  const maleResolved = useMemo(
    () => resolveCanonicalLabel(maleSelectedMesh),
    [maleSelectedMesh],
  );
  const femaleResolved = useMemo(
    () => resolveCanonicalLabel(femaleSelectedMesh),
    [femaleSelectedMesh],
  );

  const isMaleSelectionContextSkeleton = Boolean(
    isMarrowCompare &&
      maleResolved &&
      maleResolved.systemId === 'skeletal',
  );
  const isFemaleSelectionContextSkeleton = Boolean(
    isMarrowCompare &&
      femaleResolved &&
      femaleResolved.systemId === 'skeletal',
  );

  const maleMissingOnFemale = Boolean(
    isMarrowCompare &&
      maleResolved &&
      !isMaleSelectionContextSkeleton &&
      !sharedCanonicalSet.has(maleResolved.canonicalId),
  );
  const femaleMissingOnMale = Boolean(
    isMarrowCompare &&
      femaleResolved &&
      !isFemaleSelectionContextSkeleton &&
      !sharedCanonicalSet.has(femaleResolved.canonicalId),
  );

  const structuresMatch = Boolean(
    maleResolved &&
      femaleResolved &&
      maleResolved.canonicalId === femaleResolved.canonicalId &&
      (!isMarrowCompare ||
        (!isMaleSelectionContextSkeleton &&
          !isFemaleSelectionContextSkeleton &&
          sharedCanonicalSet.has(maleResolved.canonicalId))),
  );

  const evictActiveCompareMarrowCaches = useCallback(
    (includeFemaleContext: boolean) => {
      if (isMarrowCompareSystemId(systemId)) {
        for (const url of MARROW_COMPARE_URLS_BY_SYSTEM[systemId]) {
          releaseAnatomyAsset(url);
        }
      }
      if (includeFemaleContext) {
        releaseAnatomyAsset(MARROW_LO_MODEL_URLS.femaleSkeletalContext);
      }
    },
    [systemId],
  );

  const handleSwitchCompareSystem = useCallback(
    (nextSystem: AnatomicalSystemId) => {
      if (nextSystem === systemId) return;
      const nextNeedsFemaleContext =
        nextSystem === 'organs' ||
        nextSystem === 'nervous' ||
        nextSystem === 'ligaments';
      evictActiveCompareMarrowCaches(!nextNeedsFemaleContext);
      onSwitchSystem(nextSystem);
    },
    [evictActiveCompareMarrowCaches, onSwitchSystem, systemId],
  );

  const handleExitCompareMode = useCallback(() => {
    evictActiveCompareMarrowCaches(true);
    onExitCompare();
  }, [evictActiveCompareMarrowCaches, onExitCompare]);

  const handleToggleContextSkeleton = useCallback(() => {
    setShowContextSkeleton((prev) => {
      if (prev) {
        releaseAnatomyAsset(MARROW_LO_MODEL_URLS.femaleSkeletalContext);
      }
      return !prev;
    });
  }, []);

  const handleMaleExtraLoaded = useCallback((assetId: string) => {
    if (assetId !== 'compare-male-skel-context') {
      setMaleLoading(false);
    }
  }, []);

  const handleFemaleExtraLoaded = useCallback((assetId: string) => {
    if (assetId !== 'compare-female-skel-context') {
      setFemaleLoading(false);
    }
  }, []);

  const maleHeaderMeshSummary = useMemo(() => {
    if (systemId === 'organs') {
      const lymphoidSub = maleConfig?.subLayerAssetPaths?.find(
        (sub) => sub.id === 'lymphoid-male',
      );
      const total =
        (maleConfig?.meshCount ?? 0) + (lymphoidSub?.nodeCount ?? 0);
      return `${total} ${total === 1 ? 'mesh' : 'meshes'}${maleConfig?.license ? ` · ${maleConfig.license.name}` : ''}`;
    }
    if (maleConfig?.meshCount) {
      const count = maleConfig.meshCount;
      return `${count} ${count === 1 ? 'mesh' : 'meshes'}${maleConfig.license ? ` · ${maleConfig.license.name}` : ''}`;
    }
    return 'Pending';
  }, [maleConfig, systemId]);

  const femaleHudBadgeText = useMemo(() => {
    if (femaleLocalUpload) return null;
    if (isMarrowCompare) {
      return MARROW_COMPARE_COVERAGE_INFO[systemId].femaleHudBadge;
    }
    if (femaleConfig?.id === 'muscular-female') {
      return 'Regional Lower Extremity Only';
    }
    if (femaleConfig?.id === 'skeletal-female') {
      return 'Pelvis & C1–L6 Spine';
    }
    return null;
  }, [femaleConfig?.id, femaleLocalUpload, isMarrowCompare, systemId]);

  const relevantNotes = useMemo(() => {
    const activeCanonical =
      maleResolved?.canonicalId ?? femaleResolved?.canonicalId ?? null;
    const systemNotes = COMPARATIVE_ANATOMY_NOTES.filter(
      (n) => n.systemId === systemId,
    );
    if (!activeCanonical) {
      return systemNotes;
    }
    const matched = systemNotes.filter((n) =>
      n.structureIds.includes(activeCanonical),
    );
    return matched.length > 0 ? matched : systemNotes;
  }, [femaleResolved, maleResolved, systemId]);

  const effectiveFemaleUrl =
    femaleLocalUpload?.url ?? femaleConfig?.assetPath ?? null;

  useEffect(() => {
    setMaleLoading(Boolean(maleConfig?.assetPath));
  }, [maleConfig?.assetPath, systemId]);

  useEffect(() => {
    setFemaleLoading(Boolean(effectiveFemaleUrl));
  }, [effectiveFemaleUrl, systemId]);

  const femaleModelSource: ActiveAnatomyModelSource = {
    mode: femaleLocalUpload
      ? 'local-upload'
      : femaleConfig?.assetPath
        ? 'configured-url'
        : 'none',
    url: effectiveFemaleUrl,
    fileName:
      femaleLocalUpload?.fileName ??
      (femaleConfig?.assetPath?.split('/').pop() ?? null),
  };

  const maleModelSource: ActiveAnatomyModelSource = {
    mode: maleConfig?.assetPath ? 'configured-url' : 'none',
    url: maleConfig?.assetPath ?? null,
    fileName: maleConfig?.assetPath?.split('/').pop() ?? null,
  };

  const defaultCam = maleConfig?.defaultCamera ?? FALLBACK_CAMERA;
  const femaleCam = femaleConfig?.defaultCamera ?? FALLBACK_CAMERA;

  return (
    <div className="flex flex-1 flex-col bg-[#F7F9FC] px-4 pt-4 pb-10 text-[#172033] sm:px-6 lg:px-8">
      {/* Top Comparative Toolbar Bar (Aetheris Crisp White Card) */}
      <div className="mx-auto flex w-full max-w-[92rem] flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#D6E3FB] bg-white px-4 py-2.5 shadow-[0_2px_10px_rgba(16,28,44,0.05)]">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExitCompareMode}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D6E3FB] bg-[#F7F9FC] px-3 py-1.5 text-xs font-semibold text-[#172033] transition-colors hover:bg-[#EAF2FF] hover:text-[#002A78]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Single View</span>
          </button>

          <div className="flex items-center gap-2">
            <Columns2 className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
            <h1 className="font-display text-[17px] text-[#172033] sm:text-[18px]">
              Comparative Anatomy — {systemLabel}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <div className="flex flex-wrap items-center gap-1 rounded-full border border-[#D6E3FB] bg-[#F7F9FC] p-1">
            {MARROW_COMPARE_SYSTEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSwitchCompareSystem(item.id)}
                aria-pressed={systemId === item.id}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                  systemId === item.id
                    ? 'bg-[#2563EB] text-white shadow-[0_2px_6px_rgba(37,99,235,0.28)]'
                    : 'text-[#525F73] hover:bg-white hover:text-[#172033]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {supportsContextSkeleton ? (
            <button
              type="button"
              onClick={handleToggleContextSkeleton}
              aria-pressed={showContextSkeleton}
              title="Toggle translucent native-frame skeletal context in each pane"
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                showContextSkeleton
                  ? 'border-[#2563EB]/35 bg-[#EAF2FF] text-[#002A78]'
                  : 'border-[#D6E3FB] bg-white text-[#525F73] hover:bg-[#F7F9FC] hover:text-[#172033]'
              }`}
            >
              <Layers className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden="true" />
              <span>Context Skeleton</span>
            </button>
          ) : null}

          <button
            type="button"
            onClick={onRequestFemaleUpload}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#D6E3FB] bg-white px-3 py-1.5 text-xs font-semibold text-[#172033] transition-colors hover:bg-[#EAF2FF] hover:text-[#002A78]"
          >
            <FileUp className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden="true" />
            <span>Load Female GLB</span>
          </button>
        </div>
      </div>

      {/* Side-by-Side Independent 3D Viewports */}
      <div className="mx-auto mt-4 grid w-full max-w-[92rem] grid-cols-1 gap-4 lg:grid-cols-2">
        {/* LEFT PANE: MALE ANATOMY */}
        <section
          aria-label="Male anatomy comparison viewport"
          className="flex flex-col overflow-hidden rounded-2xl border border-[#D6E3FB] bg-white shadow-[0_6px_24px_rgba(16,28,44,0.08)]"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D6E3FB] bg-white px-4 py-2.5 lg:flex-nowrap">
            <div className="flex min-w-0 items-center gap-2">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#15803D]" />
              <span className="whitespace-nowrap text-xs font-semibold uppercase tracking-wider text-[#172033]">
                Male Anatomy
              </span>
              <span className="truncate rounded-full bg-[#F7F9FC] border border-[#D6E3FB] px-2.5 py-0.5 font-mono text-[10.5px] font-medium text-[#525F73]">
                {maleHeaderMeshSummary}
              </span>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              {PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setMalePreset(p.id);
                    setMalePresetVersion((v) => v + 1);
                  }}
                  className={`rounded-md px-2 py-1 text-[11px] font-semibold transition-colors ${
                    malePreset === p.id
                      ? 'bg-[#2563EB] text-white'
                      : 'text-[#525F73] hover:bg-[#EAF2FF] hover:text-[#002A78]'
                  }`}
                >
                  {p.label}
                </button>
              ))}
              <button
                type="button"
                title="Reset Male camera"
                onClick={() =>
                  setMaleCommand((prev) => ({
                    type: 'reset',
                    sequence: (prev?.sequence ?? 0) + 1,
                  }))
                }
                className="ml-1 flex h-6 w-6 items-center justify-center rounded-md border border-[#D6E3FB] bg-[#F7F9FC] text-[#525F73] hover:bg-[#EAF2FF] hover:text-[#002A78]"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="relative h-[430px] w-full bg-[#101C2C] sm:h-[490px]">
            <AnatomyViewer
              modelSource={maleModelSource}
              skeletalUrl={
                systemId === 'skeletal' ? (maleConfig?.assetPath ?? null) : null
              }
              muscularUrl={
                systemId === 'muscular' ? (maleConfig?.assetPath ?? null) : null
              }
              skeletalCoordinateFrame={
                systemId === 'skeletal'
                  ? maleConfig?.coordinateFrame
                  : undefined
              }
              muscularCoordinateFrame={
                systemId === 'muscular'
                  ? maleConfig?.coordinateFrame
                  : undefined
              }
              extraSystemMounts={maleCompareMounts}
              shouldRenderSkeletal={systemId === 'skeletal'}
              shouldRenderMuscular={systemId === 'muscular'}
              localUploadUrl={null}
              activeSystemLabel={systemLabel}
              isActiveSystemAvailable={
                maleConfig?.status === 'available' || maleCompareMounts.length > 0
              }
              isModelLoading={maleLoading}
              defaultFocus={defaultCam}
              layers={layers}
              hiddenMuscleGroups={hiddenMuscleGroups}
              cameraPreset={malePreset}
              presetVersion={malePresetVersion}
              cameraCommand={maleCommand}
              autoRotate={false}
              showReferenceGrid
              showAnatomicalAxes={false}
              wireframeMode={false}
              selectedMeshName={maleSelectedMesh?.meshNodeName ?? null}
              isolatedMeshName={null}
              hiddenMeshNames={EMPTY_HIDDEN_MESHES}
              onSelectMesh={onSelectMaleMesh}
              onClearSelection={onClearMaleSelection}
              onSkeletalLoaded={() => setMaleLoading(false)}
              onMuscularLoaded={() => setMaleLoading(false)}
              onExtraSystemLoaded={handleMaleExtraLoaded}
              onRequestLocalUpload={NOOP}
              onShowSkeletalSystem={() => handleSwitchCompareSystem('skeletal')}
              onRestoreAllMeshes={NOOP}
            />
          </div>

          <div className="flex items-center justify-between gap-2 border-t border-[#D6E3FB] bg-white px-4 py-2.5 text-xs">
            <span className="truncate text-[#525F73]">
              Selected:{' '}
              <strong className="font-semibold text-[#172033]">
                {maleResolved?.label ?? 'Click any structure to inspect'}
              </strong>
            </span>
            <div className="flex shrink-0 items-center gap-2">
              {isMaleSelectionContextSkeleton ? (
                <span className="rounded-full border border-[#D6E3FB] bg-[#F7F9FC] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#525F73]">
                  Context Skeleton
                </span>
              ) : maleMissingOnFemale ? (
                <span className="rounded-full bg-[#FEF3C7] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#78350F]">
                  Not Present in Female Asset
                </span>
              ) : structuresMatch ? (
                <span className="rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#14532D]">
                  Matched Structure
                </span>
              ) : null}
              {maleSelectedMesh ? (
                <button
                  type="button"
                  onClick={onClearMaleSelection}
                  className="rounded p-0.5 text-[#525F73] hover:bg-[#F7F9FC] hover:text-[#172033]"
                  aria-label="Clear male selection"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              ) : null}
            </div>
          </div>
        </section>

        {/* RIGHT PANE: FEMALE ANATOMY */}
        <section
          aria-label="Female anatomy comparison viewport"
          className="flex flex-col overflow-hidden rounded-2xl border border-[#D6E3FB] bg-white shadow-[0_6px_24px_rgba(16,28,44,0.08)]"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D6E3FB] bg-white px-4 py-2.5 lg:flex-nowrap">
            <div className="flex min-w-0 items-center gap-2">
              <span
                className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                  effectiveFemaleUrl ? 'bg-[#15803D]' : 'bg-[#B45309]'
                }`}
              />
              <span className="whitespace-nowrap text-xs font-semibold uppercase tracking-wider text-[#172033]">
                Female Anatomy
              </span>
              <span className="truncate rounded-full border border-[#D6E3FB] bg-[#F7F9FC] px-2.5 py-0.5 font-mono text-[10.5px] font-medium text-[#525F73]">
                {femaleLocalUpload
                  ? 'Local GLB'
                  : femaleConfig?.meshCount
                    ? `${femaleConfig.meshCount} ${femaleConfig.meshCount === 1 ? 'mesh' : 'meshes'}${femaleConfig.license ? ` · ${femaleConfig.license.name}` : ''}`
                    : 'Asset Pending'}
              </span>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              {effectiveFemaleUrl ? (
                <>
                  {PRESETS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setFemalePreset(p.id);
                        setFemalePresetVersion((v) => v + 1);
                      }}
                      className={`rounded-md px-2 py-1 text-[11px] font-semibold transition-colors ${
                        femalePreset === p.id
                          ? 'bg-[#2563EB] text-white'
                          : 'text-[#525F73] hover:bg-[#EAF2FF] hover:text-[#002A78]'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    title="Reset Female camera"
                    onClick={() =>
                      setFemaleCommand((prev) => ({
                        type: 'reset',
                        sequence: (prev?.sequence ?? 0) + 1,
                      }))
                    }
                    className="ml-1 flex h-6 w-6 items-center justify-center rounded-md border border-[#D6E3FB] bg-[#F7F9FC] text-[#525F73] hover:bg-[#EAF2FF] hover:text-[#002A78]"
                  >
                    <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  </button>
                  {femaleLocalUpload ? (
                    <button
                      type="button"
                      onClick={onClearFemaleUpload}
                      title="Unload local female GLB"
                      className="ml-1 rounded-md border border-[#D6E3FB] bg-[#F7F9FC] px-2 py-1 text-[10.5px] font-semibold text-[#525F73] hover:bg-[#EAF2FF] hover:text-[#002A78]"
                    >
                      Unload
                    </button>
                  ) : null}
                </>
              ) : (
                <span className="font-mono text-[10.5px] font-medium text-[#B45309]">
                  Independent Stage Ready
                </span>
              )}
            </div>
          </div>

          <div className="relative h-[430px] w-full bg-[#101C2C] sm:h-[490px]">
            {femaleHudBadgeText ? (
              <div className="pointer-events-none absolute top-3 left-3 z-10">
                <span className="inline-flex items-center rounded-full border border-[#BAC7DF]/25 bg-[#253142]/88 px-3 py-1 font-mono text-[10.5px] font-medium text-[#EBF1FF] backdrop-blur-md">
                  {femaleHudBadgeText}
                </span>
              </div>
            ) : null}
            {effectiveFemaleUrl ? (
              <AnatomyViewer
                modelSource={femaleModelSource}
                skeletalUrl={
                  !femaleLocalUpload && systemId === 'skeletal'
                    ? effectiveFemaleUrl
                    : null
                }
                muscularUrl={
                  !femaleLocalUpload && systemId === 'muscular'
                    ? effectiveFemaleUrl
                    : null
                }
                skeletalCoordinateFrame={
                  !femaleLocalUpload && systemId === 'skeletal'
                    ? femaleConfig?.coordinateFrame
                    : undefined
                }
                muscularCoordinateFrame={
                  !femaleLocalUpload && systemId === 'muscular'
                    ? femaleConfig?.coordinateFrame
                    : undefined
                }
                extraSystemMounts={femaleCompareMounts}
                shouldRenderSkeletal={
                  !femaleLocalUpload && systemId === 'skeletal'
                }
                shouldRenderMuscular={
                  !femaleLocalUpload && systemId === 'muscular'
                }
                localUploadUrl={femaleLocalUpload?.url ?? null}
                activeSystemLabel={`Female ${systemLabel}`}
                isActiveSystemAvailable
                isModelLoading={femaleLoading}
                defaultFocus={femaleCam}
                layers={layers}
                hiddenMuscleGroups={hiddenMuscleGroups}
                cameraPreset={femalePreset}
                presetVersion={femalePresetVersion}
                cameraCommand={femaleCommand}
                autoRotate={false}
                showReferenceGrid
                showAnatomicalAxes={false}
                wireframeMode={false}
                selectedMeshName={femaleSelectedMesh?.meshNodeName ?? null}
                isolatedMeshName={null}
                hiddenMeshNames={EMPTY_HIDDEN_MESHES}
                onSelectMesh={onSelectFemaleMesh}
                onClearSelection={onClearFemaleSelection}
                onSkeletalLoaded={() => setFemaleLoading(false)}
                onMuscularLoaded={() => setFemaleLoading(false)}
                onExtraSystemLoaded={handleFemaleExtraLoaded}
                onRequestLocalUpload={onRequestFemaleUpload}
                onShowSkeletalSystem={() => handleSwitchCompareSystem('skeletal')}
                onRestoreAllMeshes={NOOP}
              />
            ) : (
              <div className="flex h-full items-center justify-center bg-[#101C2C] p-6">
                <div className="max-w-md rounded-2xl border border-[#D6E3FB] bg-white p-6 text-center text-[#172033] shadow-[0_20px_50px_rgba(0,0,0,0.35)]">
                  <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-[#FEF3C7] text-[#B45309]">
                    <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#B45309]">
                    Female {systemLabel} Asset Pending
                  </p>
                  <h2 className="mt-1.5 font-display text-lg text-[#172033]">
                    Verified Full-Body Female GLB Not Yet Bundled
                  </h2>
                  <p className="mt-2 text-xs leading-relaxed text-[#525F73]">
                    {femaleConfig?.pendingReason ??
                      'A verified open-license full-body female 3D model is not yet bundled for this system. The male model is intentionally never relabeled as female.'}
                  </p>
                  {femaleConfig?.candidateSourceNote ? (
                    <p className="mt-2 rounded-xl border border-[#D6E3FB] bg-[#F7F9FC] px-3 py-2 text-[11px] text-[#525F73]">
                      {femaleConfig.candidateSourceNote}
                    </p>
                  ) : null}
                  <div className="mt-4 flex justify-center">
                    <button
                      type="button"
                      onClick={onRequestFemaleUpload}
                      className="inline-flex items-center gap-2 rounded-full bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1D4ED8]"
                    >
                      <FileUp className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Load Local Female GLB / glTF</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between gap-2 border-t border-[#D6E3FB] bg-white px-4 py-2.5 text-xs">
            <span className="truncate text-[#525F73]">
              Selected:{' '}
              <strong className="font-semibold text-[#172033]">
                {femaleResolved?.label ??
                  (effectiveFemaleUrl
                    ? 'Click any structure to inspect'
                    : 'Awaiting female 3D asset')}
              </strong>
            </span>
            <div className="flex shrink-0 items-center gap-2">
              {isFemaleSelectionContextSkeleton ? (
                <span className="rounded-full border border-[#D6E3FB] bg-[#F7F9FC] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#525F73]">
                  Context Skeleton
                </span>
              ) : femaleMissingOnMale ? (
                <span className="rounded-full bg-[#FEF3C7] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#78350F]">
                  Not Present in Male Asset
                </span>
              ) : structuresMatch ? (
                <span className="rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#14532D]">
                  Matched Structure
                </span>
              ) : null}
              {femaleSelectedMesh ? (
                <button
                  type="button"
                  onClick={onClearFemaleSelection}
                  className="rounded p-0.5 text-[#525F73] hover:bg-[#F7F9FC] hover:text-[#172033]"
                  aria-label="Clear female selection"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              ) : null}
            </div>
          </div>
        </section>
      </div>

      {/* Verified Cross-Sex Canonical Coverage Summary for Marrow Compare Systems */}
      {isMarrowCompare ? (
        <section
          aria-label="Verified cross-sex canonical structure coverage"
          className="mx-auto mt-5 w-full max-w-[92rem] rounded-2xl border border-[#D6E3FB] bg-white p-5 text-[#172033] shadow-[0_2px_10px_rgba(16,28,44,0.05)]"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShieldCheck
                className="h-4 w-4 text-[#2563EB]"
                aria-hidden="true"
              />
              <h2 className="font-display text-[17px] text-[#172033]">
                Verified Canonical Coverage — {systemLabel} (
                {sharedCanonicalIds.length} Shared Canonical ID
                {sharedCanonicalIds.length === 1 ? '' : 's'})
              </h2>
            </div>
            <span className="rounded-full bg-[#EAF2FF] px-3 py-0.5 font-mono text-[10.5px] font-medium text-[#002A78]">
              Marrow CC BY-SA 4.0 · Female via HuBMAP HRA v1.5 (CC BY 4.0)
            </span>
          </div>

          <div className="mt-3.5 grid grid-cols-1 gap-3 text-xs md:grid-cols-2">
            <div className="rounded-xl border border-[#D6E3FB] bg-[#F7F9FC] p-3.5">
              <p className="font-mono text-[10.5px] font-semibold uppercase tracking-wider text-[#15803D]">
                Male Asset Scope (marrow-male-standing-v1)
              </p>
              <p className="mt-1 leading-relaxed text-[#525F73]">
                {MARROW_COMPARE_COVERAGE_INFO[systemId].maleScope}
              </p>
            </div>
            <div className="rounded-xl border border-[#D6E3FB] bg-[#F7F9FC] p-3.5">
              <p className="font-mono text-[10.5px] font-semibold uppercase tracking-wider text-[#2563EB]">
                Female Asset Scope (marrow-female-standing-v1)
              </p>
              <p className="mt-1 leading-relaxed text-[#525F73]">
                {MARROW_COMPARE_COVERAGE_INFO[systemId].femaleScope}
              </p>
            </div>
          </div>

          <div className="mt-3 flex items-start gap-2 rounded-xl border border-[#F59E0B]/30 bg-[#FEF3C7]/65 p-3 text-[11.5px] text-[#78350F]">
            <Info
              className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]"
              aria-hidden="true"
            />
            <span>
              {MARROW_COMPARE_COVERAGE_INFO[systemId].availabilityNote}
            </span>
          </div>
        </section>
      ) : null}

      {/* Verified Comparative Educational Notes */}
      {relevantNotes.length > 0 ? (
        <section
          aria-label="Verified comparative anatomical explanations"
          className="mx-auto mt-5 w-full max-w-[92rem] space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
              <h2 className="font-display text-[17px] text-[#172033]">
                Verified Comparative Anatomy Notes ({relevantNotes.length})
              </h2>
            </div>
            <p className="text-[11.5px] text-[#525F73]">
              Distinguishing population-level anatomical averages from
              individual variation · OpenStax A&amp;P 2e &amp; Gray&apos;s
              Anatomy
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {relevantNotes.map((note) => (
              <article
                key={note.id}
                className="rounded-2xl border border-[#D6E3FB] bg-white p-4 text-[#172033] shadow-[0_2px_10px_rgba(16,28,44,0.04)]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-[16px] text-[#172033]">
                    {note.title.en}
                  </h3>
                  <span className="rounded-full bg-[#EAF2FF] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#002A78]">
                    {SEX_SCOPE_LABELS[note.sexScope]}
                  </span>
                </div>

                <p className="mt-2 text-xs leading-relaxed text-[#525F73]">
                  {note.summary.en}
                </p>

                <ul className="mt-2.5 space-y-1 text-xs text-[#172033]">
                  {note.documentedDifferences.en.map((diff) => (
                    <li key={diff} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#2563EB]" />
                      <span className="leading-relaxed">{diff}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-3 flex items-start gap-2 rounded-xl border border-[#D6E3FB] bg-[#EAF2FF]/50 p-2.5 text-[11.5px] text-[#172033]">
                  <Info
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2563EB]"
                    aria-hidden="true"
                  />
                  <span>
                    <strong className="font-semibold text-[#002A78]">
                      Individual variation:
                    </strong>{' '}
                    {note.individualVariationNote.en}
                  </span>
                </div>
              </article>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}

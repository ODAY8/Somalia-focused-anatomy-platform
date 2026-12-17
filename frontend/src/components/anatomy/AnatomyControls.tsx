import { memo, useMemo, useState } from 'react';
import {
  Activity,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Compass,
  Eye,
  EyeOff,
  FileUp,
  HelpCircle,
  Layers,
  RotateCcw,
  Search,
  ShieldCheck,
  X,
  XCircle,
} from 'lucide-react';
import {
  DU_FEMALE_CATEGORY_LABELS,
  DU_FEMALE_REGION_LABELS,
  MARROW_SUBCATEGORY_LABELS,
  MUSCLE_GROUP_LABELS,
  MUSCULAR_REGION_LABELS,
  QUIZ_DIFFICULTY_LABELS,
  SKELETAL_REGION_LABELS,
  type DuFemaleLowerExtremityRegion,
  type DuFemaleTissueCategory,
} from '@/features/anatomy/data';
import type {
  FemaleMarrowOverlayKey,
  FemaleMarrowOverlayState,
  MaleMarrowOverlayKey,
  MaleMarrowOverlayState,
  QuizRoundState,
} from '@/features/anatomy/hooks';
import {
  searchDuFemaleStructures,
  searchFemaleSkeletalStructures,
  searchMarrowStructures,
  searchMuscularStructures,
  searchSkeletalStructures,
} from '@/features/anatomy/services';
import type { DuCategoryDisplayState } from './DuFemaleMuscularStage';
import type {
  AnatomicalAspect,
  AnatomicalLayer,
  AnatomicalSystem,
  AnatomicalSystemId,
  AnatomyLearningMode,
  AnatomyViewMode,
  GuidedLearningTrack,
  MuscleGroupId,
  MuscleLaterality,
  MuscleLayerDepth,
  MuscularGuidedTrack,
  MuscularRegion,
  MuscularSessionProgress,
  QuizDifficulty,
  SkeletalRegion,
  SkeletalSessionProgress,
  SupportedLocale,
} from '@/features/anatomy/types';
import { resolveLocalizedList, resolveLocalizedText } from '@/features/anatomy/types';
import { MuscleActionsPanel } from './MuscleActionsPanel';

export interface AnatomyControlsProps {
  readonly systems: readonly AnatomicalSystem[];
  readonly activeSystemId: AnatomicalSystemId | 'all';
  readonly viewMode: AnatomyViewMode;
  readonly femaleAvailable: boolean;
  readonly isFemaleMuscularPending?: boolean;
  readonly isFemaleDuMuscularActive?: boolean;
  readonly duCategoryState?: DuCategoryDisplayState;
  readonly duLateralityFilter?: 'all' | 'left' | 'right';
  readonly duDepthFilter?: 'all' | 'superficial' | 'deep';
  readonly maleMarrowOverlays?: MaleMarrowOverlayState;
  readonly activeMaleMarrowOverlayKeys?: readonly MaleMarrowOverlayKey[];
  readonly femaleMarrowOverlays?: FemaleMarrowOverlayState;
  readonly activeFemaleMarrowOverlayKeys?: readonly FemaleMarrowOverlayKey[];
  readonly canUseCombinedMode?: boolean;
  readonly combinedMode: boolean;
  readonly isMuscularActive: boolean;
  readonly layers: readonly AnatomicalLayer[];
  readonly hiddenMuscleGroups: readonly MuscleGroupId[];
  readonly selectedMeshName: string | null;
  readonly hiddenMeshNames: readonly string[];
  readonly isolatedMeshName: string | null;
  readonly learningMode: AnatomyLearningMode;
  readonly guidedTracks: readonly GuidedLearningTrack[];
  readonly activeTrack: GuidedLearningTrack | null;
  readonly activeStepIndex: number;
  readonly muscularGuidedTracks: readonly MuscularGuidedTrack[];
  readonly activeMuscularTrack: MuscularGuidedTrack | null;
  readonly activeMuscularStepIndex: number;
  readonly quizDifficulty: QuizDifficulty;
  readonly quizRound: QuizRoundState | null;
  readonly progress: SkeletalSessionProgress;
  readonly muscularProgress: MuscularSessionProgress;
  readonly locale?: SupportedLocale;
  readonly onSelectSystem: (systemId: AnatomicalSystemId | 'all') => void;
  readonly onChangeViewMode: (mode: AnatomyViewMode) => void;
  readonly onToggleCombinedMode: () => void;
  readonly onRequestLocalUpload?: () => void;
  readonly onToggleLayerVisibility: (layerId: string) => void;
  readonly onChangeLayerOpacity: (layerId: string, opacity: number) => void;
  readonly onToggleMuscleGroupVisibility: (groupId: MuscleGroupId) => void;
  readonly onToggleDuCategoryVisibility?: (
    category: DuFemaleTissueCategory,
  ) => void;
  readonly onChangeDuCategoryOpacity?: (
    category: DuFemaleTissueCategory,
    opacity: number,
  ) => void;
  readonly onApplyDuViewPreset?: (
    preset: 'combined' | 'muscles-only' | 'skeleton-only',
  ) => void;
  readonly onChangeDuLateralityFilter?: (
    filter: 'all' | 'left' | 'right',
  ) => void;
  readonly onChangeDuDepthFilter?: (
    filter: 'all' | 'superficial' | 'deep',
  ) => void;
  readonly onToggleMaleMarrowOverlay?: (key: MaleMarrowOverlayKey) => void;
  readonly onChangeMaleMarrowOverlayOpacity?: (
    key: MaleMarrowOverlayKey,
    opacity: number,
  ) => void;
  readonly onApplyMaleMarrowPreset?: (
    preset: 'skeleton-only' | 'visceral-nerves' | 'full-with-skin',
  ) => void;
  readonly onToggleFemaleMarrowOverlay?: (key: FemaleMarrowOverlayKey) => void;
  readonly onChangeFemaleMarrowOverlayOpacity?: (
    key: FemaleMarrowOverlayKey,
    opacity: number,
  ) => void;
  readonly onApplyFemaleMarrowPreset?: (
    preset: 'specialist' | 'context-organs' | 'full-with-skin',
  ) => void;
  readonly onSelectStructure: (glbNodeName: string) => void;
  readonly onShowHiddenMesh: (glbNodeName: string) => void;
  readonly onRestoreAllMeshes: () => void;
  readonly onChangeLearningMode: (mode: AnatomyLearningMode) => void;
  readonly onSelectGuidedTrack: (trackId: string) => void;
  readonly onGoToGuidedStep: (stepIndex: number) => void;
  readonly onSelectMuscularGuidedTrack: (trackId: string) => void;
  readonly onGoToMuscularGuidedStep: (stepIndex: number) => void;
  readonly onChangeQuizDifficulty: (difficulty: QuizDifficulty) => void;
  readonly onNextQuizQuestion: () => void;
  readonly onRevealQuizAnswer: () => void;
}

const SKELETAL_REGION_OPTIONS: readonly {
  readonly id: SkeletalRegion | 'all';
  readonly label: string;
}[] = [
  { id: 'all', label: 'All Skeletal Regions (108)' },
  { id: 'cranium', label: 'Cranium' },
  { id: 'facial-skeleton', label: 'Facial Skeleton' },
  { id: 'vertebral-column', label: 'Vertebral Column' },
  { id: 'thoracic-cage', label: 'Thoracic Cage' },
  { id: 'pectoral-girdle', label: 'Pectoral Girdle' },
  { id: 'upper-limb', label: 'Upper Limb' },
  { id: 'pelvic-girdle', label: 'Pelvic Girdle' },
  { id: 'lower-limb', label: 'Lower Limb' },
  { id: 'laryngeal-and-hyoid', label: 'Hyoid & Larynx' },
  { id: 'auditory-ossicles', label: 'Auditory Ossicles' },
] as const;

const FEMALE_SKELETAL_REGION_OPTIONS: readonly {
  readonly id: SkeletalRegion | 'all';
  readonly label: string;
}[] = [
  { id: 'all', label: 'Female Pelvis & Spine (39)' },
  { id: 'pelvic-girdle', label: 'Pelvic Girdle (12)' },
  { id: 'vertebral-column', label: 'Vertebral Column C1–L6 (27)' },
] as const;

const MUSCULAR_REGION_OPTIONS: readonly {
  readonly id: MuscularRegion | 'all';
  readonly label: string;
}[] = [
  { id: 'all', label: 'All Muscular Regions (126)' },
  ...(Object.keys(MUSCULAR_REGION_LABELS) as MuscularRegion[]).map((id) => ({
    id,
    label: MUSCULAR_REGION_LABELS[id],
  })),
];

const MUSCLE_GROUP_IDS = Object.keys(MUSCLE_GROUP_LABELS) as MuscleGroupId[];

const DIFFICULTIES: readonly QuizDifficulty[] = [
  'foundational',
  'intermediate',
  'advanced',
] as const;

const DU_REGION_OPTIONS: readonly {
  readonly id: DuFemaleLowerExtremityRegion | 'all';
  readonly label: string;
}[] = [
  { id: 'all', label: 'All Lower Extremity' },
  ...(Object.keys(DU_FEMALE_REGION_LABELS) as DuFemaleLowerExtremityRegion[]).map(
    (id) => ({
      id,
      label: DU_FEMALE_REGION_LABELS[id],
    }),
  ),
];

const DU_CATEGORY_CONTROLS: readonly {
  readonly id: DuFemaleTissueCategory;
  readonly label: string;
  readonly count: number;
}[] = [
  { id: 'muscle', label: 'Muscles', count: 76 },
  { id: 'bone', label: 'DU Contextual Bones', count: 28 },
  { id: 'cartilage', label: 'Articular Cartilages', count: 16 },
  { id: 'ligament', label: 'Knee Ligaments', count: 8 },
] as const;

const MALE_MARROW_OVERLAY_CONTROLS: readonly {
  readonly key: MaleMarrowOverlayKey;
  readonly label: string;
  readonly count: number;
  readonly sizeHint: string;
}[] = [
  { key: 'organs', label: 'Organs', count: 38, sizeHint: '0.86 MB' },
  { key: 'lymphoid', label: 'Lymphoid', count: 21, sizeHint: '0.30 MB' },
  { key: 'nervous', label: 'Nervous', count: 106, sizeHint: '1.42 MB' },
  {
    key: 'ligaments',
    label: 'Ligaments & Joints',
    count: 46,
    sizeHint: '0.48 MB',
  },
  {
    key: 'skin',
    label: 'Translucent Skin',
    count: 3,
    sizeHint: '0.15 MB',
  },
] as const;

const FEMALE_MARROW_OVERLAY_CONTROLS: readonly {
  readonly key: FemaleMarrowOverlayKey;
  readonly marrowKey:
    | 'female-skeletal'
    | 'female-organs'
    | 'female-nervous'
    | 'female-ligaments'
    | 'female-skin';
  readonly label: string;
  readonly scopeHint: string;
}[] = [
  {
    key: 'skeletalContext',
    marrowKey: 'female-skeletal',
    label: 'Context Skeleton',
    scopeHint: '21 · Context',
  },
  {
    key: 'organs',
    marrowKey: 'female-organs',
    label: 'Organs',
    scopeHint: '32 · Viscera',
  },
  {
    key: 'nervous',
    marrowKey: 'female-nervous',
    label: 'Nervous',
    scopeHint: '37 · CNS Only',
  },
  {
    key: 'ligaments',
    marrowKey: 'female-ligaments',
    label: 'Ligaments',
    scopeHint: '10 · Knee Only',
  },
  {
    key: 'skin',
    marrowKey: 'female-skin',
    label: 'Translucent Skin',
    scopeHint: '1 · 0.24 MB',
  },
] as const;

/**
 * Floating left dark-clinical control & learning rail supporting:
 * - Instant Skeletal / Muscular / Combined system switching
 * - Explore (full multi-faceted search, layer & muscle-group visibility)
 * - Muscle Actions (9 biomechanical actions mapped to verified muscles)
 * - Guided Learning (3 skeletal + 8 muscular tracks with objectives)
 * - 3D Identification Quiz (progressive difficulty + post-answer explanations)
 */
export const AnatomyControls = memo(function AnatomyControls({
  systems,
  activeSystemId,
  viewMode,
  isFemaleMuscularPending = false,
  isFemaleDuMuscularActive = false,
  duCategoryState,
  duLateralityFilter = 'all',
  duDepthFilter = 'all',
  maleMarrowOverlays,
  activeMaleMarrowOverlayKeys = [],
  femaleMarrowOverlays,
  activeFemaleMarrowOverlayKeys = [],
  canUseCombinedMode = true,
  combinedMode,
  isMuscularActive,
  layers,
  hiddenMuscleGroups,
  selectedMeshName,
  hiddenMeshNames,
  isolatedMeshName,
  learningMode,
  guidedTracks,
  activeTrack,
  activeStepIndex,
  muscularGuidedTracks,
  activeMuscularTrack,
  activeMuscularStepIndex,
  quizDifficulty,
  quizRound,
  progress,
  muscularProgress,
  locale = 'en',
  onSelectSystem,
  onChangeViewMode,
  onToggleCombinedMode,
  onRequestLocalUpload,
  onToggleLayerVisibility,
  onChangeLayerOpacity,
  onToggleMuscleGroupVisibility,
  onToggleDuCategoryVisibility,
  onChangeDuCategoryOpacity,
  onApplyDuViewPreset,
  onChangeDuLateralityFilter,
  onChangeDuDepthFilter,
  onToggleMaleMarrowOverlay,
  onChangeMaleMarrowOverlayOpacity,
  onApplyMaleMarrowPreset,
  onToggleFemaleMarrowOverlay,
  onChangeFemaleMarrowOverlayOpacity,
  onApplyFemaleMarrowPreset,
  onSelectStructure,
  onShowHiddenMesh,
  onRestoreAllMeshes,
  onChangeLearningMode,
  onSelectGuidedTrack,
  onGoToGuidedStep,
  onSelectMuscularGuidedTrack,
  onGoToMuscularGuidedStep,
  onChangeQuizDifficulty,
  onNextQuizQuestion,
  onRevealQuizAnswer,
}: AnatomyControlsProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [skeletalRegion, setSkeletalRegion] = useState<SkeletalRegion | 'all'>(
    'all',
  );
  const [muscularRegion, setMuscularRegion] = useState<MuscularRegion | 'all'>(
    'all',
  );
  const [muscleGroupFilter, setMuscleGroupFilter] = useState<
    MuscleGroupId | 'all'
  >('all');
  const [lateralityFilter, setLateralityFilter] = useState<
    MuscleLaterality | 'all'
  >('all');
  const [aspectFilter, setAspectFilter] = useState<AnatomicalAspect | 'all'>(
    'all',
  );
  const [depthFilter, setDepthFilter] = useState<
    Exclude<MuscleLayerDepth, 'context'> | 'all'
  >('all');
  const [duCategoryFilter, setDuCategoryFilter] = useState<
    DuFemaleTissueCategory | 'all'
  >('muscle');
  const [duRegionFilter, setDuRegionFilter] = useState<
    DuFemaleLowerExtremityRegion | 'all'
  >('all');

  const [layersExpanded, setLayersExpanded] = useState(false);
  const [groupsExpanded, setGroupsExpanded] = useState(false);
  const [overlaysExpanded, setOverlaysExpanded] = useState(false);
  const [femaleOverlaysExpanded, setFemaleOverlaysExpanded] = useState(false);
  const [maleSearchScope, setMaleSearchScope] = useState<'skeletal' | 'overlays'>(
    'skeletal',
  );
  const [marrowSystemFilter, setMarrowSystemFilter] = useState<
    MaleMarrowOverlayKey | 'all'
  >('all');
  const [femaleMarrowFilter, setFemaleMarrowFilter] = useState<
    FemaleMarrowOverlayKey | 'all'
  >('all');
  const [marrowSideFilter, setMarrowSideFilter] = useState<
    'all' | 'left' | 'right' | 'midline'
  >('all');

  const hasActiveFemaleOverlays =
    viewMode === 'female' && activeFemaleMarrowOverlayKeys.length > 0;
  const isFemaleSkeletalView =
    viewMode === 'female' && !isMuscularActive && !hasActiveFemaleOverlays;
  const hasActiveMaleOverlays =
    viewMode === 'male' && activeMaleMarrowOverlayKeys.length > 0;
  const effectiveMaleSearchScope: 'skeletal' | 'overlays' =
    hasActiveMaleOverlays && !isMuscularActive ? maleSearchScope : 'skeletal';

  const effectiveSkeletalRegion: SkeletalRegion | 'all' = isFemaleSkeletalView
    ? skeletalRegion === 'pelvic-girdle' ||
      skeletalRegion === 'vertebral-column'
      ? skeletalRegion
      : 'all'
    : skeletalRegion;

  const skeletalResults = useMemo(
    () =>
      isMuscularActive
        ? []
        : isFemaleSkeletalView
          ? searchFemaleSkeletalStructures(
              searchQuery,
              effectiveSkeletalRegion,
              locale,
            )
          : searchSkeletalStructures(searchQuery, skeletalRegion, locale),
    [
      effectiveSkeletalRegion,
      isFemaleSkeletalView,
      isMuscularActive,
      locale,
      searchQuery,
      skeletalRegion,
    ],
  );

  const muscularResults = useMemo(
    () =>
      isMuscularActive && !isFemaleDuMuscularActive
        ? searchMuscularStructures(
            {
              query: searchQuery,
              region: muscularRegion,
              muscleGroup: muscleGroupFilter,
              laterality: lateralityFilter,
              aspect: aspectFilter,
              layerDepth: depthFilter,
            },
            locale,
          )
        : [],
    [
      aspectFilter,
      depthFilter,
      isFemaleDuMuscularActive,
      isMuscularActive,
      lateralityFilter,
      locale,
      muscleGroupFilter,
      muscularRegion,
      searchQuery,
    ],
  );

  const duFemaleResults = useMemo(
    () =>
      isFemaleDuMuscularActive
        ? searchDuFemaleStructures({
            query: searchQuery,
            category: duCategoryFilter,
            region: duRegionFilter,
            laterality: duLateralityFilter,
            layerDepth: duDepthFilter,
          })
        : [],
    [
      duCategoryFilter,
      duDepthFilter,
      duLateralityFilter,
      duRegionFilter,
      isFemaleDuMuscularActive,
      searchQuery,
    ],
  );

  const maleOverlayResults = useMemo(() => {
    if (effectiveMaleSearchScope !== 'overlays') {
      return [];
    }
    const activeKeySet = new Set(activeMaleMarrowOverlayKeys);
    return searchMarrowStructures({
      query: searchQuery,
      representation: 'male',
      marrowSystemKey:
        marrowSystemFilter === 'all' ? 'all' : marrowSystemFilter,
      laterality: marrowSideFilter,
    }).filter((entry) =>
      activeKeySet.has(entry.marrowSystemKey as MaleMarrowOverlayKey),
    );
  }, [
    activeMaleMarrowOverlayKeys,
    effectiveMaleSearchScope,
    marrowSideFilter,
    marrowSystemFilter,
    searchQuery,
  ]);

  const femaleOverlayResults = useMemo(() => {
    if (!hasActiveFemaleOverlays) {
      return [];
    }
    const activeMarrowKeys = new Set(
      activeFemaleMarrowOverlayKeys.map(
        (key) =>
          FEMALE_MARROW_OVERLAY_CONTROLS.find((c) => c.key === key)?.marrowKey,
      ),
    );
    const filterMarrowKey =
      femaleMarrowFilter === 'all'
        ? 'all'
        : (FEMALE_MARROW_OVERLAY_CONTROLS.find(
            (c) => c.key === femaleMarrowFilter,
          )?.marrowKey ?? 'all');

    return searchMarrowStructures({
      query: searchQuery,
      representation: 'female',
      marrowSystemKey: filterMarrowKey,
      laterality: marrowSideFilter,
    }).filter((entry) => activeMarrowKeys.has(entry.marrowSystemKey as never));
  }, [
    activeFemaleMarrowOverlayKeys,
    femaleMarrowFilter,
    hasActiveFemaleOverlays,
    marrowSideFilter,
    searchQuery,
  ]);

  const currentGuidedStep = activeTrack?.steps[activeStepIndex] ?? null;
  const currentMuscularStep =
    activeMuscularTrack?.steps[activeMuscularStepIndex] ?? null;

  return (
    <aside
      aria-label="Anatomy system switcher, search, and learning modes"
      className="flex w-full flex-col gap-2.5 lg:w-[18.75rem]"
    >
      {/* Primary System Switcher: Skeletal | Muscular | Combined */}
      <div className="rounded-2xl border border-[#D6E3FB] bg-white/95 p-2 text-[#172033] shadow-[0_8px_28px_rgba(16,28,44,0.16)] backdrop-blur-md">
        <div className="mb-1.5 flex items-center justify-between px-1">
          <span className="text-[13px] font-semibold text-[#172033]">
            Anatomy Systems
          </span>
          <span className="rounded-full bg-[#EAF2FF] px-2 py-0.5 font-mono text-[10px] font-medium text-[#002A78]">
            {hasActiveFemaleOverlays
              ? 'Female Marrow'
              : viewMode === 'female'
                ? 'Female'
                : 'Male'}
          </span>
        </div>
        <div className="grid grid-cols-3 gap-1 rounded-xl border border-[#D6E3FB] bg-[#F7F9FC] p-0.5">
          <button
            type="button"
            onClick={() => onSelectSystem('skeletal')}
            aria-pressed={
              activeSystemId === 'skeletal' &&
              !combinedMode &&
              !hasActiveFemaleOverlays
            }
            className={`rounded-lg py-1.5 text-[11.5px] font-semibold transition-all duration-150 ${
              activeSystemId === 'skeletal' &&
              !combinedMode &&
              !hasActiveFemaleOverlays
                ? 'bg-[#2563EB] text-white shadow-[0_2px_6px_rgba(37,99,235,0.28)]'
                : 'text-[#525F73] hover:bg-white hover:text-[#172033]'
            }`}
          >
            Skeletal
          </button>
          <button
            type="button"
            onClick={() => onSelectSystem('muscular')}
            aria-pressed={
              activeSystemId === 'muscular' &&
              !combinedMode &&
              !hasActiveFemaleOverlays
            }
            className={`rounded-lg py-1.5 text-[11.5px] font-semibold transition-all duration-150 ${
              activeSystemId === 'muscular' &&
              !combinedMode &&
              !hasActiveFemaleOverlays
                ? 'bg-[#2563EB] text-white shadow-[0_2px_6px_rgba(37,99,235,0.28)]'
                : 'text-[#525F73] hover:bg-white hover:text-[#172033]'
            }`}
          >
            Muscular
          </button>
          <button
            type="button"
            disabled={!canUseCombinedMode}
            onClick={onToggleCombinedMode}
            aria-pressed={combinedMode || activeSystemId === 'all'}
            title={
              canUseCombinedMode
                ? 'Overlay muscular and skeletal 3D models together to inspect bony attachments'
                : isFemaleDuMuscularActive || viewMode === 'female'
                  ? 'DU Female Lower-Extremity Muscular includes its own 52 co-registered DU contextual structures and is kept separate from NIH HRA skeletal-female.glb'
                  : 'Combined overlay requires compatible skeletal and muscular coordinate frames'
            }
            className={`rounded-lg py-1.5 text-[11.5px] font-semibold transition-all duration-150 ${
              !canUseCombinedMode
                ? 'cursor-not-allowed text-[#BAC7DF]'
                : combinedMode || activeSystemId === 'all'
                  ? 'bg-[#2563EB] text-white shadow-[0_2px_6px_rgba(37,99,235,0.28)]'
                  : 'text-[#525F73] hover:bg-white hover:text-[#172033]'
            }`}
          >
            Combined
          </button>
        </div>
      </div>

      {/* Honest Pending-Asset Panel for Female Muscular */}
      {isFemaleMuscularPending ? (
        <div className="rounded-2xl border border-[#F59E0B]/40 bg-white/95 p-4 text-[#172033] shadow-[0_8px_28px_rgba(16,28,44,0.16)] backdrop-blur-md">
          <div className="flex items-center gap-2 text-[#B45309]">
            <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
            <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.1em]">
              Female Muscular Pending
            </p>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-[#525F73]">
            No verified open-license full-body female muscular GLB is integrated
            yet. Male muscles are intentionally hidden here rather than
            relabeled as female.
          </p>
          <div className="mt-3 flex flex-col gap-1.5">
            {onRequestLocalUpload ? (
              <button
                type="button"
                onClick={onRequestLocalUpload}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#2563EB] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1D4ED8]"
              >
                <FileUp className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Load Local Female GLB</span>
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => onSelectSystem('skeletal')}
              className="rounded-xl border border-[#D6E3FB] bg-[#F7F9FC] px-3 py-1.5 text-xs font-semibold text-[#172033] transition-colors hover:bg-[#EAF2FF] hover:text-[#002A78]"
            >
              View Female Skeletal (39 Meshes)
            </button>
            <button
              type="button"
              onClick={() => onChangeViewMode('male')}
              className="rounded-xl border border-[#D6E3FB] bg-[#F7F9FC] px-3 py-1.5 text-xs font-semibold text-[#172033] transition-colors hover:bg-[#EAF2FF] hover:text-[#002A78]"
            >
              Switch to Male Muscular (126 Muscles)
            </button>
          </div>
        </div>
      ) : null}

      {/* Regional Female Lower-Extremity Scope Badge */}
      {isFemaleDuMuscularActive ? (
        <div className="rounded-2xl border border-[#D6E3FB] bg-white/95 p-3 text-[#172033] shadow-[0_8px_28px_rgba(16,28,44,0.16)] backdrop-blur-md">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-[#2563EB]">
              Regional Female Lower Extremity
            </span>
            <span className="shrink-0 whitespace-nowrap rounded-full bg-[#DCFCE7] px-2 py-0.5 font-mono text-[9.5px] font-semibold text-[#14532D]">
              CC BY 4.0
            </span>
          </div>
          <p className="mt-1.5 text-[11px] leading-snug text-[#525F73]">
            University of Denver VHF · 76 muscles + 52 co-registered DU
            contextual structures (28 bones, 16 cartilages, 8 knee ligaments).
            Upper-body, pelvic floor &amp; intrinsic foot muscles are not
            included.
          </p>
        </div>
      ) : null}

      {/* Learning Mode Tabs */}
      {!isFemaleMuscularPending ? (
      <>
      {!isFemaleDuMuscularActive && !hasActiveFemaleOverlays ? (
      <div
        role="tablist"
        aria-label="Learning mode"
        className={`grid gap-1 rounded-2xl border border-[#D6E3FB] bg-white/95 p-1.5 text-[#172033] shadow-[0_6px_20px_rgba(16,28,44,0.12)] backdrop-blur-md ${
          isMuscularActive ? 'grid-cols-4' : 'grid-cols-3'
        }`}
      >
        <button
          type="button"
          role="tab"
          aria-selected={learningMode === 'explore'}
          onClick={() => onChangeLearningMode('explore')}
          className={`inline-flex items-center justify-center gap-1 rounded-xl py-1.5 text-[11.5px] font-semibold transition-all duration-150 ${
            learningMode === 'explore'
              ? 'bg-[#EAF2FF] text-[#2563EB] shadow-xs'
              : 'text-[#525F73] hover:bg-[#F7F9FC] hover:text-[#172033]'
          }`}
        >
          <Compass className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Explore</span>
        </button>

        {isMuscularActive ? (
          <button
            type="button"
            role="tab"
            aria-selected={learningMode === 'actions'}
            onClick={() => onChangeLearningMode('actions')}
            className={`inline-flex items-center justify-center gap-1 rounded-xl py-1.5 text-[11.5px] font-semibold transition-all duration-150 ${
              learningMode === 'actions'
                ? 'bg-[#EAF2FF] text-[#2563EB] shadow-xs'
                : 'text-[#525F73] hover:bg-[#F7F9FC] hover:text-[#172033]'
            }`}
          >
            <Activity className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Actions</span>
          </button>
        ) : null}

        <button
          type="button"
          role="tab"
          aria-selected={learningMode === 'guided'}
          onClick={() => onChangeLearningMode('guided')}
          className={`inline-flex items-center justify-center gap-1 rounded-xl py-1.5 text-[11.5px] font-semibold transition-all duration-150 ${
            learningMode === 'guided'
              ? 'bg-[#EAF2FF] text-[#2563EB] shadow-xs'
              : 'text-[#525F73] hover:bg-[#F7F9FC] hover:text-[#172033]'
          }`}
        >
          <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Guided</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={learningMode === 'quiz'}
          onClick={() => onChangeLearningMode('quiz')}
          className={`inline-flex items-center justify-center gap-1 rounded-xl py-1.5 text-[11.5px] font-semibold transition-all duration-150 ${
            learningMode === 'quiz'
              ? 'bg-[#EAF2FF] text-[#2563EB] shadow-xs'
              : 'text-[#525F73] hover:bg-[#F7F9FC] hover:text-[#172033]'
          }`}
        >
          <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Quiz</span>
        </button>
      </div>
      ) : null}

      {/* Mode 1: Explore (Search + Filters + Layers + Groups) */}
      {learningMode === 'explore' ||
      isFemaleDuMuscularActive ||
      hasActiveFemaleOverlays ? (
        <>
          <div className="rounded-2xl border border-[#D6E3FB] bg-white/95 p-3.5 text-[#172033] shadow-[0_8px_28px_rgba(16,28,44,0.16)] backdrop-blur-md">
            <div className="mb-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Search className="h-3.5 w-3.5 text-[#2563EB]" />
                <h2 className="text-[12.5px] font-semibold text-[#172033]">
                  {hasActiveFemaleOverlays
                    ? 'Find Female Overlay'
                    : isFemaleDuMuscularActive
                      ? 'Find Lower-Limb Structure'
                      : isMuscularActive
                        ? 'Find Muscle'
                        : effectiveMaleSearchScope === 'overlays'
                          ? 'Find Overlay Structure'
                          : 'Find Bone'}
                </h2>
              </div>
              <span className="font-mono text-[10.5px] font-medium text-[#525F73]">
                {hasActiveFemaleOverlays
                  ? femaleOverlayResults.length
                  : isFemaleDuMuscularActive
                    ? duFemaleResults.length
                    : isMuscularActive
                      ? muscularResults.length
                      : effectiveMaleSearchScope === 'overlays'
                        ? maleOverlayResults.length
                        : skeletalResults.length}{' '}
                shown
              </span>
            </div>

            {hasActiveMaleOverlays && !isMuscularActive ? (
              <div className="mb-2 grid grid-cols-2 gap-1 rounded-xl border border-[#D6E3FB] bg-[#F7F9FC] p-0.5">
                <button
                  type="button"
                  onClick={() => setMaleSearchScope('skeletal')}
                  aria-pressed={effectiveMaleSearchScope === 'skeletal'}
                  className={`rounded-lg py-1 text-[11px] font-semibold transition-colors ${
                    effectiveMaleSearchScope === 'skeletal'
                      ? 'bg-[#2563EB] text-white'
                      : 'text-[#525F73] hover:text-[#172033]'
                  }`}
                >
                  Skeleton (108)
                </button>
                <button
                  type="button"
                  onClick={() => setMaleSearchScope('overlays')}
                  aria-pressed={effectiveMaleSearchScope === 'overlays'}
                  className={`rounded-lg py-1 text-[11px] font-semibold transition-colors ${
                    effectiveMaleSearchScope === 'overlays'
                      ? 'bg-[#2563EB] text-white'
                      : 'text-[#525F73] hover:text-[#172033]'
                  }`}
                >
                  Marrow Overlays ({activeMaleMarrowOverlayKeys.length})
                </button>
              </div>
            ) : null}

            {/* Instant Search */}
            <div className="relative">
              <input
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder={
                  hasActiveFemaleOverlays
                    ? 'Search uterus, liver, cerebellum, ACL…'
                    : isFemaleDuMuscularActive
                      ? 'Search gluteus, rectus femoris, ACL…'
                      : isMuscularActive
                        ? 'Search biceps, deltoid, hamstring…'
                        : effectiveMaleSearchScope === 'overlays'
                          ? 'Search liver, lungs, cerebellum, ACL…'
                          : isFemaleSkeletalView
                            ? 'Search sacrum, ilium, pubis, L5…'
                            : 'Search femur, clavicle, atlas…'
                }
                aria-label={
                  isMuscularActive
                    ? 'Search muscular structures'
                    : 'Search skeletal structures'
                }
                className="w-full rounded-xl border border-[#D6E3FB] bg-[#F7F9FC] py-2 pr-8 pl-3 text-xs text-[#172033] placeholder:text-[#68758A] focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-[#525F73] hover:text-[#172033]"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              ) : null}
            </div>

            {/* Filters */}
            {hasActiveFemaleOverlays ? (
              <div className="mt-2 grid grid-cols-2 gap-1.5">
                <select
                  value={femaleMarrowFilter}
                  onChange={(event) =>
                    setFemaleMarrowFilter(
                      event.target.value as FemaleMarrowOverlayKey | 'all',
                    )
                  }
                  aria-label="Filter active Female Marrow overlays by system"
                  className="w-full rounded-lg border border-[#D6E3FB] bg-[#F7F9FC] px-2 py-1.5 text-[11px] font-medium text-[#172033] focus:border-[#2563EB] focus:bg-white focus:outline-none"
                >
                  <option value="all">All Active Overlays</option>
                  {activeFemaleMarrowOverlayKeys.map((key) => {
                    const meta = FEMALE_MARROW_OVERLAY_CONTROLS.find(
                      (c) => c.key === key,
                    );
                    return (
                      <option key={key} value={key}>
                        {meta?.label ?? key}
                      </option>
                    );
                  })}
                </select>
                <select
                  value={marrowSideFilter}
                  onChange={(event) =>
                    setMarrowSideFilter(
                      event.target.value as
                        | 'all'
                        | 'left'
                        | 'right'
                        | 'midline',
                    )
                  }
                  aria-label="Filter Female Marrow overlay structures by side"
                  className="w-full rounded-lg border border-[#D6E3FB] bg-[#F7F9FC] px-2 py-1.5 text-[11px] font-medium text-[#172033] focus:border-[#2563EB] focus:bg-white focus:outline-none"
                >
                  <option value="all">All Sides</option>
                  <option value="left">Left</option>
                  <option value="right">Right</option>
                  <option value="midline">Midline</option>
                </select>
              </div>
            ) : isFemaleDuMuscularActive ? (
              <div className="mt-2 space-y-1.5">
                <div className="grid grid-cols-2 gap-1.5">
                  <select
                    value={duCategoryFilter}
                    onChange={(event) =>
                      setDuCategoryFilter(
                        event.target.value as DuFemaleTissueCategory | 'all',
                      )
                    }
                    aria-label="Filter DU structures by anatomical category"
                    className="w-full rounded-lg border border-[#D6E3FB] bg-[#F7F9FC] px-2 py-1.5 text-[11px] font-medium text-[#172033] focus:border-[#2563EB] focus:bg-white focus:outline-none"
                  >
                    <option value="muscle">Muscles (76)</option>
                    <option value="bone">DU Bones (28)</option>
                    <option value="cartilage">Cartilages (16)</option>
                    <option value="ligament">Ligaments (8)</option>
                    <option value="all">All 128 Structures</option>
                  </select>

                  <select
                    value={duRegionFilter}
                    onChange={(event) =>
                      setDuRegionFilter(
                        event.target.value as
                          | DuFemaleLowerExtremityRegion
                          | 'all',
                      )
                    }
                    aria-label="Filter DU structures by lower-extremity compartment"
                    className="w-full rounded-lg border border-[#D6E3FB] bg-[#F7F9FC] px-2 py-1.5 text-[11px] font-medium text-[#172033] focus:border-[#2563EB] focus:bg-white focus:outline-none"
                  >
                    {DU_REGION_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  <select
                    value={duLateralityFilter}
                    onChange={(event) =>
                      onChangeDuLateralityFilter?.(
                        event.target.value as 'all' | 'left' | 'right',
                      )
                    }
                    aria-label="Filter DU female lower extremity by left or right side"
                    className="w-full rounded-lg border border-[#D6E3FB] bg-[#F7F9FC] px-2 py-1 text-[10.5px] font-medium text-[#172033] focus:border-[#2563EB] focus:bg-white focus:outline-none"
                  >
                    <option value="all">Left &amp; Right</option>
                    <option value="left">Left Only</option>
                    <option value="right">Right Only</option>
                  </select>

                  <select
                    value={duDepthFilter}
                    onChange={(event) =>
                      onChangeDuDepthFilter?.(
                        event.target.value as 'all' | 'superficial' | 'deep',
                      )
                    }
                    aria-label="Filter DU muscles by superficial or deep layer"
                    className="w-full rounded-lg border border-[#D6E3FB] bg-[#F7F9FC] px-2 py-1 text-[10.5px] font-medium text-[#172033] focus:border-[#2563EB] focus:bg-white focus:outline-none"
                  >
                    <option value="all">All Muscle Layers</option>
                    <option value="superficial">Superficial</option>
                    <option value="deep">Deep</option>
                  </select>
                </div>
              </div>
            ) : isMuscularActive ? (
              <div className="mt-2 space-y-1.5">
                <div className="grid grid-cols-2 gap-1.5">
                  <select
                    value={muscularRegion}
                    onChange={(event) =>
                      setMuscularRegion(
                        event.target.value as MuscularRegion | 'all',
                      )
                    }
                    aria-label="Filter muscles by region"
                    className="w-full rounded-lg border border-[#D6E3FB] bg-[#F7F9FC] px-2 py-1.5 text-[11px] font-medium text-[#172033] focus:border-[#2563EB] focus:bg-white focus:outline-none"
                  >
                    {MUSCULAR_REGION_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>

                  <select
                    value={muscleGroupFilter}
                    onChange={(event) =>
                      setMuscleGroupFilter(
                        event.target.value as MuscleGroupId | 'all',
                      )
                    }
                    aria-label="Filter muscles by muscle group"
                    className="w-full rounded-lg border border-[#D6E3FB] bg-[#F7F9FC] px-2 py-1.5 text-[11px] font-medium text-[#172033] focus:border-[#2563EB] focus:bg-white focus:outline-none"
                  >
                    <option value="all">All 18 Groups</option>
                    {MUSCLE_GROUP_IDS.map((gid) => (
                      <option key={gid} value={gid}>
                        {MUSCLE_GROUP_LABELS[gid]}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-3 gap-1">
                  <select
                    value={lateralityFilter}
                    onChange={(event) =>
                      setLateralityFilter(
                        event.target.value as MuscleLaterality | 'all',
                      )
                    }
                    aria-label="Filter muscles by laterality"
                    className="w-full rounded-lg border border-[#D6E3FB] bg-[#F7F9FC] px-1.5 py-1 text-[10.5px] font-medium text-[#172033] focus:border-[#2563EB] focus:bg-white focus:outline-none"
                  >
                    <option value="all">L &amp; R</option>
                    <option value="left">Left</option>
                    <option value="right">Right</option>
                  </select>

                  <select
                    value={aspectFilter}
                    onChange={(event) =>
                      setAspectFilter(
                        event.target.value as AnatomicalAspect | 'all',
                      )
                    }
                    aria-label="Filter muscles by aspect"
                    className="w-full rounded-lg border border-[#D6E3FB] bg-[#F7F9FC] px-1.5 py-1 text-[10.5px] font-medium text-[#172033] focus:border-[#2563EB] focus:bg-white focus:outline-none"
                  >
                    <option value="all">All Views</option>
                    <option value="anterior">Anterior</option>
                    <option value="posterior">Posterior</option>
                    <option value="lateral">Lateral</option>
                    <option value="medial">Medial</option>
                  </select>

                  <select
                    value={depthFilter}
                    onChange={(event) =>
                      setDepthFilter(
                        event.target.value as
                          | Exclude<MuscleLayerDepth, 'context'>
                          | 'all',
                      )
                    }
                    aria-label="Filter muscles by superficial or deep layer"
                    className="w-full rounded-lg border border-[#D6E3FB] bg-[#F7F9FC] px-1.5 py-1 text-[10.5px] font-medium text-[#172033] focus:border-[#2563EB] focus:bg-white focus:outline-none"
                  >
                    <option value="all">All Layers</option>
                    <option value="superficial">Superficial</option>
                    <option value="deep">Deep</option>
                    <option value="tendon">Tendons</option>
                  </select>
                </div>
              </div>
            ) : effectiveMaleSearchScope === 'overlays' ? (
              <div className="mt-2 grid grid-cols-2 gap-1.5">
                <select
                  value={marrowSystemFilter}
                  onChange={(event) =>
                    setMarrowSystemFilter(
                      event.target.value as MaleMarrowOverlayKey | 'all',
                    )
                  }
                  aria-label="Filter active Marrow overlays by system"
                  className="w-full rounded-lg border border-[#D6E3FB] bg-[#F7F9FC] px-2 py-1.5 text-[11px] font-medium text-[#172033] focus:border-[#2563EB] focus:bg-white focus:outline-none"
                >
                  <option value="all">All Active Overlays</option>
                  {activeMaleMarrowOverlayKeys.map((key) => {
                    const meta = MALE_MARROW_OVERLAY_CONTROLS.find(
                      (c) => c.key === key,
                    );
                    return (
                      <option key={key} value={key}>
                        {meta?.label ?? key}
                      </option>
                    );
                  })}
                </select>
                <select
                  value={marrowSideFilter}
                  onChange={(event) =>
                    setMarrowSideFilter(
                      event.target.value as
                        | 'all'
                        | 'left'
                        | 'right'
                        | 'midline',
                    )
                  }
                  aria-label="Filter Marrow overlay structures by side"
                  className="w-full rounded-lg border border-[#D6E3FB] bg-[#F7F9FC] px-2 py-1.5 text-[11px] font-medium text-[#172033] focus:border-[#2563EB] focus:bg-white focus:outline-none"
                >
                  <option value="all">All Sides</option>
                  <option value="left">Left</option>
                  <option value="right">Right</option>
                  <option value="midline">Midline</option>
                </select>
              </div>
            ) : (
              <div className="mt-2 space-y-1.5">
                <select
                  value={effectiveSkeletalRegion}
                  onChange={(event) =>
                    setSkeletalRegion(
                      event.target.value as SkeletalRegion | 'all',
                    )
                  }
                  aria-label="Filter structures by anatomical region"
                  className="w-full rounded-lg border border-[#D6E3FB] bg-[#F7F9FC] px-2.5 py-1.5 text-[11.5px] font-medium text-[#172033] focus:border-[#2563EB] focus:bg-white focus:outline-none"
                >
                  {(isFemaleSkeletalView
                    ? FEMALE_SKELETAL_REGION_OPTIONS
                    : SKELETAL_REGION_OPTIONS
                  ).map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.label}
                    </option>
                  ))}
                </select>
                {isFemaleSkeletalView ? (
                  <p className="rounded-lg border border-[#D6E3FB] bg-[#EAF2FF]/60 px-2.5 py-1.5 text-[10.5px] leading-snug font-medium text-[#002A78]">
                    NIH HRA v1.5 · Female Pelvis &amp; C1–L6 Spine (39 meshes ·
                    CC BY 4.0)
                  </p>
                ) : null}
              </div>
            )}

            {/* Search Results */}
            <div
              className={`aetheris-scroll mt-2.5 space-y-1 overflow-y-auto pr-0.5 ${
                overlaysExpanded || femaleOverlaysExpanded
                  ? 'max-h-24'
                  : 'max-h-40'
              }`}
            >
              {hasActiveFemaleOverlays ? (
                femaleOverlayResults.length === 0 ? (
                  <p className="py-4 text-center text-xs text-[#68758A]">
                    No active Female Marrow overlay structures match current
                    filters.
                  </p>
                ) : (
                  femaleOverlayResults.map((item) => {
                    const isSelected = selectedMeshName === item.glbNodeName;
                    const isHidden = hiddenMeshNames.includes(item.glbNodeName);
                    return (
                      <button
                        key={`${item.sourceGlb}-${item.glbNodeName}`}
                        type="button"
                        onClick={() => onSelectStructure(item.glbNodeName)}
                        className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left transition-colors ${
                          isSelected
                            ? 'bg-[#2563EB] text-white'
                            : 'bg-[#F7F9FC] text-[#172033] hover:bg-[#EAF2FF] hover:text-[#002A78]'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold">
                            {item.displayNameWithSide}
                          </p>
                          <p
                            className={`truncate text-[10.5px] ${
                              isSelected ? 'text-white/85' : 'text-[#525F73]'
                            }`}
                          >
                            {MARROW_SUBCATEGORY_LABELS[item.subcategory]}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          {isHidden ? (
                            <EyeOff className="h-3 w-3 text-[#B45309]" />
                          ) : null}
                          <span
                            title="Marrow Female .lo verified canonical structure (CC BY-SA 4.0)"
                            className={`h-1.5 w-1.5 rounded-full ${
                              isSelected ? 'bg-white' : 'bg-[#2563EB]'
                            }`}
                          />
                        </div>
                      </button>
                    );
                  })
                )
              ) : isFemaleDuMuscularActive ? (
                duFemaleResults.length === 0 ? (
                  <p className="py-4 text-center text-xs text-[#68758A]">
                    No regional lower-extremity structures match current filters.
                  </p>
                ) : (
                  duFemaleResults.map((item) => {
                    const isSelected = selectedMeshName === item.glbNodeName;
                    const isHidden = hiddenMeshNames.includes(item.glbNodeName);
                    return (
                      <button
                        key={item.glbNodeName}
                        type="button"
                        onClick={() => onSelectStructure(item.glbNodeName)}
                        className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left transition-colors ${
                          isSelected
                            ? 'bg-[#2563EB] text-white'
                            : 'bg-[#F7F9FC] text-[#172033] hover:bg-[#EAF2FF] hover:text-[#002A78]'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold">
                            {item.displayNameWithSide}
                          </p>
                          <p
                            className={`truncate text-[10.5px] ${
                              isSelected ? 'text-white/85' : 'text-[#525F73]'
                            }`}
                          >
                            {item.tissueCategory === 'muscle'
                              ? `${item.layerDepth} · ${DU_FEMALE_REGION_LABELS[item.region]}`
                              : DU_FEMALE_CATEGORY_LABELS[item.tissueCategory]}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          {isHidden ? (
                            <EyeOff className="h-3 w-3 text-[#B45309]" />
                          ) : null}
                          <span
                            title="Verified University of Denver VHF dataset (CC BY 4.0)"
                            className={`h-1.5 w-1.5 rounded-full ${
                              isSelected ? 'bg-white' : 'bg-[#15803D]'
                            }`}
                          />
                        </div>
                      </button>
                    );
                  })
                )
              ) : isMuscularActive ? (
                muscularResults.length === 0 ? (
                  <p className="py-4 text-center text-xs text-[#68758A]">
                    No muscles match current filters.
                  </p>
                ) : (
                  muscularResults.map((item) => {
                    const isSelected = selectedMeshName === item.glbMeshName;
                    const isHidden = hiddenMeshNames.includes(item.glbMeshName);
                    return (
                      <button
                        key={item.glbMeshName}
                        type="button"
                        onClick={() => onSelectStructure(item.glbMeshName)}
                        className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left transition-colors ${
                          isSelected
                            ? 'bg-[#2563EB] text-white'
                            : 'bg-[#F7F9FC] text-[#172033] hover:bg-[#EAF2FF] hover:text-[#002A78]'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold">
                            {item.officialNameWithSide}
                          </p>
                          <p
                            className={`truncate text-[10.5px] ${
                              isSelected ? 'text-white/85' : 'text-[#525F73]'
                            }`}
                          >
                            {item.layerDepth} ·{' '}
                            {item.commonName ?? MUSCLE_GROUP_LABELS[item.muscleGroup]}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          {isHidden ? (
                            <EyeOff className="h-3 w-3 text-[#B45309]" />
                          ) : null}
                          {item.verificationStatus === 'verified-reference' ? (
                            <span
                              title="Verified textbook reference"
                              className={`h-1.5 w-1.5 rounded-full ${
                                isSelected ? 'bg-white' : 'bg-[#15803D]'
                              }`}
                            />
                          ) : null}
                        </div>
                      </button>
                    );
                  })
                )
              ) : effectiveMaleSearchScope === 'overlays' ? (
                maleOverlayResults.length === 0 ? (
                  <p className="py-4 text-center text-xs text-[#68758A]">
                    No active Marrow overlay structures match current filters.
                  </p>
                ) : (
                  maleOverlayResults.map((item) => {
                    const isSelected = selectedMeshName === item.glbNodeName;
                    const isHidden = hiddenMeshNames.includes(item.glbNodeName);
                    return (
                      <button
                        key={`${item.sourceGlb}-${item.glbNodeName}`}
                        type="button"
                        onClick={() => onSelectStructure(item.glbNodeName)}
                        className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left transition-colors ${
                          isSelected
                            ? 'bg-[#2563EB] text-white'
                            : 'bg-[#F7F9FC] text-[#172033] hover:bg-[#EAF2FF] hover:text-[#002A78]'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold">
                            {item.displayNameWithSide}
                          </p>
                          <p
                            className={`truncate text-[10.5px] ${
                              isSelected ? 'text-white/85' : 'text-[#525F73]'
                            }`}
                          >
                            {MARROW_SUBCATEGORY_LABELS[item.subcategory]}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          {isHidden ? (
                            <EyeOff className="h-3 w-3 text-[#B45309]" />
                          ) : null}
                          <span
                            title="Marrow .lo verified canonical structure (CC BY-SA 4.0)"
                            className={`h-1.5 w-1.5 rounded-full ${
                              isSelected ? 'bg-white' : 'bg-[#2563EB]'
                            }`}
                          />
                        </div>
                      </button>
                    );
                  })
                )
              ) : skeletalResults.length === 0 ? (
                <p className="py-4 text-center text-xs text-[#68758A]">
                  No skeletal structures match "{searchQuery}".
                </p>
              ) : (
                skeletalResults.map((item) => {
                  const isSelected = selectedMeshName === item.glbNodeName;
                  const isHidden = hiddenMeshNames.includes(item.glbNodeName);
                  return (
                    <button
                      key={item.glbNodeName}
                      type="button"
                      onClick={() => onSelectStructure(item.glbNodeName)}
                      className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left transition-colors ${
                        isSelected
                          ? 'bg-[#2563EB] text-white'
                          : 'bg-[#F7F9FC] text-[#172033] hover:bg-[#EAF2FF] hover:text-[#002A78]'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold">
                          {item.officialNameWithSide}
                        </p>
                        <p
                          className={`truncate font-mono text-[10px] ${
                            isSelected ? 'text-white/85' : 'text-[#68758A]'
                          }`}
                        >
                          {item.glbNodeName}
                          {item.commonName ? ` · ${item.commonName}` : ''}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        {isHidden ? (
                          <EyeOff className="h-3 w-3 text-[#B45309]" />
                        ) : null}
                        {item.verificationStatus === 'verified-reference' ? (
                          <span
                            title="Verified textbook reference"
                            className={`h-1.5 w-1.5 rounded-full ${
                              isSelected ? 'bg-white' : 'bg-[#15803D]'
                            }`}
                          />
                        ) : null}
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            {/* Restore Hidden / Isolated */}
            {isolatedMeshName ||
            hiddenMeshNames.length > 0 ||
            hiddenMuscleGroups.length > 0 ? (
              <div className="mt-2.5 border-t border-[#D6E3FB] pt-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-[#525F73]">
                    {isolatedMeshName
                      ? 'Isolation active'
                      : `${hiddenMeshNames.length + hiddenMuscleGroups.length} hidden`}
                  </span>
                  <button
                    type="button"
                    onClick={onRestoreAllMeshes}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#EAF2FF] px-2.5 py-1 text-[11px] font-semibold text-[#002A78] transition-colors hover:bg-[#2563EB] hover:text-white"
                  >
                    <RotateCcw className="h-3 w-3" aria-hidden="true" />
                    <span>Restore All</span>
                  </button>
                </div>

                {hiddenMeshNames.length > 0 ? (
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {hiddenMeshNames.slice(0, 4).map((nodeName) => (
                      <button
                        key={nodeName}
                        type="button"
                        onClick={() => onShowHiddenMesh(nodeName)}
                        className="inline-flex items-center gap-1 rounded-full border border-[#D6E3FB] bg-[#F7F9FC] px-2 py-0.5 font-mono text-[9.5px] text-[#525F73] hover:bg-[#EAF2FF] hover:text-[#002A78]"
                      >
                        <Eye className="h-2.5 w-2.5" />
                        <span className="max-w-[9rem] truncate">{nodeName}</span>
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>

          {/* DU Contextual Skeleton & Tissue Visibility Controls */}
          {isFemaleDuMuscularActive && duCategoryState ? (
            <div className="rounded-2xl border border-[#D6E3FB] bg-white/95 p-3.5 text-[#172033] shadow-[0_8px_28px_rgba(16,28,44,0.16)] backdrop-blur-md">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Layers className="h-3.5 w-3.5 text-[#2563EB]" />
                  <span className="text-[12.5px] font-semibold text-[#172033]">
                    Muscles &amp; DU Context
                  </span>
                </div>
              </div>

              <div className="mt-2 grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => onApplyDuViewPreset?.('combined')}
                  className="rounded-lg border border-[#D6E3FB] bg-[#F7F9FC] px-2 py-1 text-[10.5px] font-semibold text-[#172033] transition-colors hover:bg-[#EAF2FF] hover:text-[#002A78]"
                >
                  All (128)
                </button>
                <button
                  type="button"
                  onClick={() => onApplyDuViewPreset?.('muscles-only')}
                  className="rounded-lg border border-[#D6E3FB] bg-[#F7F9FC] px-2 py-1 text-[10.5px] font-semibold text-[#172033] transition-colors hover:bg-[#EAF2FF] hover:text-[#002A78]"
                >
                  Muscles (76)
                </button>
                <button
                  type="button"
                  onClick={() => onApplyDuViewPreset?.('skeleton-only')}
                  className="col-span-2 rounded-lg border border-[#D6E3FB] bg-[#F7F9FC] px-2 py-1 text-[10.5px] font-semibold text-[#172033] transition-colors hover:bg-[#EAF2FF] hover:text-[#002A78]"
                >
                  DU Contextual Structures (52)
                </button>
              </div>

              <div className="mt-2.5 space-y-1.5">
                {DU_CATEGORY_CONTROLS.map((cat) => {
                  const setting = duCategoryState[cat.id];
                  return (
                    <div
                      key={cat.id}
                      className={`rounded-xl border p-2 transition-colors ${
                        setting.visible
                          ? 'border-[#D6E3FB] bg-[#EAF2FF]/60'
                          : 'border-transparent bg-[#F7F9FC]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-[11.5px] font-semibold text-[#172033]">
                          {cat.label}{' '}
                          <span className="font-mono text-[10px] font-normal text-[#525F73]">
                            ({cat.count})
                          </span>
                        </span>
                        <button
                          type="button"
                          onClick={() => onToggleDuCategoryVisibility?.(cat.id)}
                          aria-pressed={setting.visible}
                          aria-label={`Toggle ${cat.label} visibility`}
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md transition-colors ${
                            setting.visible
                              ? 'bg-[#2563EB]/12 text-[#2563EB]'
                              : 'bg-white text-[#68758A]'
                          }`}
                        >
                          {setting.visible ? (
                            <Eye className="h-3.5 w-3.5" />
                          ) : (
                            <EyeOff className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                      <div className="mt-1 flex items-center gap-2">
                        <input
                          type="range"
                          aria-label={`${cat.label} opacity`}
                          min={10}
                          max={100}
                          step={5}
                          disabled={!setting.visible}
                          value={Math.round(setting.opacity * 100)}
                          onChange={(event) =>
                            onChangeDuCategoryOpacity?.(
                              cat.id,
                              Number(event.target.value) / 100,
                            )
                          }
                          className="h-1.5 flex-1 rounded-full bg-white accent-[#2563EB] disabled:opacity-35"
                        />
                        <span className="w-8 text-right font-mono text-[10.5px] font-medium text-[#2563EB] tabular-nums">
                          {Math.round(setting.opacity * 100)}%
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}

          {/* Stage 3B: Male Multi-System Marrow .lo Overlays (Male mode only) */}
          {viewMode === 'male' && maleMarrowOverlays ? (
            <div className="rounded-2xl border border-[#D6E3FB] bg-white/95 p-3.5 text-[#172033] shadow-[0_8px_28px_rgba(16,28,44,0.16)] backdrop-blur-md">
              <button
                type="button"
                onClick={() => setOverlaysExpanded((v) => !v)}
                aria-expanded={overlaysExpanded}
                className="flex w-full items-center justify-between text-left"
              >
                <div className="flex items-center gap-2">
                  <Layers className="h-4 w-4 text-[#2563EB]" />
                  <span className="text-[12.5px] font-semibold text-[#172033]">
                    Male Multi-System Overlays
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="rounded-full bg-[#EAF2FF] px-2 py-0.5 font-mono text-[10px] font-medium text-[#002A78]">
                    {activeMaleMarrowOverlayKeys.length}/5
                  </span>
                  {overlaysExpanded ? (
                    <ChevronUp className="h-4 w-4 text-[#525F73]" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-[#525F73]" />
                  )}
                </div>
              </button>

              {overlaysExpanded ? (
                <div className="mt-2.5 space-y-2 border-t border-[#D6E3FB] pt-2.5">
                  <div className="grid grid-cols-3 gap-1">
                    <button
                      type="button"
                      onClick={() => onApplyMaleMarrowPreset?.('skeleton-only')}
                      className="rounded-lg border border-[#D6E3FB] bg-[#F7F9FC] px-1.5 py-1 text-[10.5px] font-semibold text-[#172033] transition-colors hover:bg-[#EAF2FF] hover:text-[#002A78]"
                    >
                      Skeleton
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onApplyMaleMarrowPreset?.('visceral-nerves')
                      }
                      className="rounded-lg border border-[#D6E3FB] bg-[#F7F9FC] px-1.5 py-1 text-[10.5px] font-semibold text-[#172033] transition-colors hover:bg-[#EAF2FF] hover:text-[#002A78]"
                    >
                      Organs+CNS
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onApplyMaleMarrowPreset?.('full-with-skin')
                      }
                      className="rounded-lg border border-[#D6E3FB] bg-[#F7F9FC] px-1.5 py-1 text-[10.5px] font-semibold text-[#172033] transition-colors hover:bg-[#EAF2FF] hover:text-[#002A78]"
                    >
                      Full+Skin
                    </button>
                  </div>

                  {/* Base Male Skeleton quick opacity/visibility control */}
                  {layers
                    .filter((l) => l.id === 'layer-skeletal-complete')
                    .map((skelLayer) => (
                      <div
                        key={skelLayer.id}
                        className="rounded-xl border border-[#D6E3FB] bg-[#EAF2FF]/65 p-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-[11.5px] font-semibold text-[#002A78]">
                            Base Skeleton{' '}
                            <span className="font-mono text-[10px] font-normal text-[#2563EB]">
                              (108 · Native)
                            </span>
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              onToggleLayerVisibility(skelLayer.id)
                            }
                            aria-pressed={skelLayer.visible}
                            aria-label="Toggle Base Skeleton visibility"
                            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md ${
                              skelLayer.visible
                                ? 'bg-[#2563EB]/12 text-[#2563EB]'
                                : 'bg-white text-[#68758A]'
                            }`}
                          >
                            {skelLayer.visible ? (
                              <Eye className="h-3.5 w-3.5" />
                            ) : (
                              <EyeOff className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                        <div className="mt-1.5 flex items-center gap-2">
                          <input
                            type="range"
                            aria-label="Base Skeleton opacity"
                            min={10}
                            max={100}
                            step={5}
                            disabled={!skelLayer.visible}
                            value={Math.round(skelLayer.opacity * 100)}
                            onChange={(event) =>
                              onChangeLayerOpacity(
                                skelLayer.id,
                                Number(event.target.value) / 100,
                              )
                            }
                            className="h-1.5 flex-1 rounded-full bg-white accent-[#2563EB] disabled:opacity-35"
                          />
                          <span className="w-8 text-right font-mono text-[10.5px] font-medium text-[#2563EB] tabular-nums">
                            {Math.round(skelLayer.opacity * 100)}%
                          </span>
                        </div>
                      </div>
                    ))}

                  {/* 5 Lazy-Loaded Male Marrow .lo Overlay Layers */}
                  <div className="space-y-1.5">
                    {MALE_MARROW_OVERLAY_CONTROLS.map((item) => {
                      const setting = maleMarrowOverlays[item.key];
                      return (
                        <div
                          key={item.key}
                          className={`rounded-xl border p-2 transition-colors ${
                            setting.enabled
                              ? 'border-[#D6E3FB] bg-[#EAF2FF]/60'
                              : 'border-transparent bg-[#F7F9FC] hover:border-[#D6E3FB]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate text-[11.5px] font-semibold text-[#172033]">
                              {item.label}{' '}
                              <span className="font-mono text-[9.5px] font-normal text-[#525F73]">
                                ({item.count} · {item.sizeHint})
                              </span>
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                onToggleMaleMarrowOverlay?.(item.key)
                              }
                              aria-pressed={setting.enabled}
                              aria-label={`Toggle ${item.label} overlay`}
                              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md transition-colors ${
                                setting.enabled
                                  ? 'bg-[#2563EB]/12 text-[#2563EB]'
                                  : 'bg-white text-[#68758A]'
                              }`}
                            >
                              {setting.enabled ? (
                                <Eye className="h-3.5 w-3.5" />
                              ) : (
                                <EyeOff className="h-3.5 w-3.5" />
                              )}
                            </button>
                          </div>
                          <div className="mt-1 flex items-center gap-2">
                            <input
                              type="range"
                              aria-label={`${item.label} opacity`}
                              min={10}
                              max={100}
                              step={5}
                              disabled={!setting.enabled}
                              value={Math.round(setting.opacity * 100)}
                              onChange={(event) =>
                                onChangeMaleMarrowOverlayOpacity?.(
                                  item.key,
                                  Number(event.target.value) / 100,
                                )
                              }
                              className="h-1.5 flex-1 rounded-full bg-white accent-[#2563EB] disabled:opacity-35"
                            />
                            <span
                              className={`w-8 text-right font-mono text-[10.5px] font-medium tabular-nums ${
                                setting.enabled
                                  ? 'text-[#2563EB]'
                                  : 'text-[#68758A]'
                              }`}
                            >
                              {Math.round(setting.opacity * 100)}%
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <p className="rounded-xl border border-[#D6E3FB] bg-[#F7F9FC] px-2.5 py-1.5 text-[10px] leading-snug text-[#525F73]">
                    Native{' '}
                    <code className="font-mono font-medium text-[#172033]">
                      marrow-male-standing-v1
                    </code>{' '}
                    (scale 1.0, lazy load/unload · CC BY-SA 4.0). Vascular &amp;
                    Marrow Muscular excluded.
                  </p>
                </div>
              ) : null}
            </div>
          ) : null}

          {/* Stage 3C: Female Multi-System Marrow .lo Overlays */}
          {viewMode === 'female' && femaleMarrowOverlays ? (
            <div className="rounded-2xl border border-[#D6E3FB] bg-white/95 p-3.5 text-[#172033] shadow-[0_8px_28px_rgba(16,28,44,0.16)] backdrop-blur-md">
              <button
                type="button"
                onClick={() => setFemaleOverlaysExpanded((v) => !v)}
                aria-expanded={femaleOverlaysExpanded}
                className="flex w-full items-center justify-between text-left"
              >
                <div className="flex items-center gap-2">
                  <Layers className="h-4 w-4 text-[#2563EB]" />
                  <span className="text-[12.5px] font-semibold text-[#172033]">
                    Female Multi-System Overlays
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="rounded-full bg-[#EAF2FF] px-2 py-0.5 font-mono text-[10px] font-medium text-[#002A78]">
                    {activeFemaleMarrowOverlayKeys.length}/5
                  </span>
                  {femaleOverlaysExpanded ? (
                    <ChevronUp className="h-4 w-4 text-[#525F73]" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-[#525F73]" />
                  )}
                </div>
              </button>

              {femaleOverlaysExpanded ? (
                <div className="mt-2.5 space-y-2 border-t border-[#D6E3FB] pt-2.5">
                  <div className="grid grid-cols-3 gap-1">
                    <button
                      type="button"
                      onClick={() => onApplyFemaleMarrowPreset?.('specialist')}
                      className="rounded-lg border border-[#D6E3FB] bg-[#F7F9FC] px-1.5 py-1 text-[10.5px] font-semibold text-[#172033] transition-colors hover:bg-[#EAF2FF] hover:text-[#002A78]"
                    >
                      Specialist
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onApplyFemaleMarrowPreset?.('context-organs')
                      }
                      className="rounded-lg border border-[#D6E3FB] bg-[#F7F9FC] px-1.5 py-1 text-[10.5px] font-semibold text-[#172033] transition-colors hover:bg-[#EAF2FF] hover:text-[#002A78]"
                    >
                      Organs+CNS
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onApplyFemaleMarrowPreset?.('full-with-skin')
                      }
                      className="rounded-lg border border-[#D6E3FB] bg-[#F7F9FC] px-1.5 py-1 text-[10.5px] font-semibold text-[#172033] transition-colors hover:bg-[#EAF2FF] hover:text-[#002A78]"
                    >
                      Full+Skin
                    </button>
                  </div>

                  <div className="space-y-1.5">
                    {FEMALE_MARROW_OVERLAY_CONTROLS.map((item) => {
                      const setting = femaleMarrowOverlays[item.key];
                      return (
                        <div
                          key={item.key}
                          className={`rounded-xl border p-2 transition-colors ${
                            setting.enabled
                              ? 'border-[#D6E3FB] bg-[#EAF2FF]/60'
                              : 'border-transparent bg-[#F7F9FC] hover:border-[#D6E3FB]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate text-[11.5px] font-semibold text-[#172033]">
                              {item.label}{' '}
                              <span className="font-mono text-[9.5px] font-normal text-[#525F73]">
                                ({item.scopeHint})
                              </span>
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                onToggleFemaleMarrowOverlay?.(item.key)
                              }
                              aria-pressed={setting.enabled}
                              aria-label={`Toggle Female ${item.label} overlay`}
                              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md transition-colors ${
                                setting.enabled
                                  ? 'bg-[#2563EB]/12 text-[#2563EB]'
                                  : 'bg-white text-[#68758A]'
                              }`}
                            >
                              {setting.enabled ? (
                                <Eye className="h-3.5 w-3.5" />
                              ) : (
                                <EyeOff className="h-3.5 w-3.5" />
                              )}
                            </button>
                          </div>
                          <div className="mt-1 flex items-center gap-2">
                            <input
                              type="range"
                              aria-label={`Female ${item.label} opacity`}
                              min={10}
                              max={100}
                              step={5}
                              disabled={!setting.enabled}
                              value={Math.round(setting.opacity * 100)}
                              onChange={(event) =>
                                onChangeFemaleMarrowOverlayOpacity?.(
                                  item.key,
                                  Number(event.target.value) / 100,
                                )
                              }
                              className="h-1.5 flex-1 rounded-full bg-white accent-[#2563EB] disabled:opacity-35"
                            />
                            <span
                              className={`w-8 text-right font-mono text-[10.5px] font-medium tabular-nums ${
                                setting.enabled
                                  ? 'text-[#2563EB]'
                                  : 'text-[#68758A]'
                              }`}
                            >
                              {Math.round(setting.opacity * 100)}%
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <p className="rounded-xl border border-[#D6E3FB] bg-[#F7F9FC] px-2.5 py-1.5 text-[10px] leading-snug text-[#525F73]">
                    Native{' '}
                    <code className="font-mono font-medium text-[#172033]">
                      marrow-female-standing-v1
                    </code>{' '}
                    (HuBMAP HRA v1.5 via Marrow, CC BY-SA 4.0). Kept separate
                    from CC BY 4.0 HRA pelvis/spine &amp; DU lower-limb models.
                    Context skeleton omits skull/ribs/arms/feet; nervous is CNS
                    only; ligaments are knee only.
                  </p>
                </div>
              ) : null}
            </div>
          ) : null}

          {/* Collapsible Layer & Systems Controls */}
          <div className="rounded-2xl border border-[#D6E3FB] bg-white/95 p-3.5 text-[#172033] shadow-[0_8px_28px_rgba(16,28,44,0.16)] backdrop-blur-md">
            <button
              type="button"
              onClick={() => setLayersExpanded((v) => !v)}
              aria-expanded={layersExpanded}
              className="flex w-full items-center justify-between text-left"
            >
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-[#2563EB]" />
                <span className="text-[12.5px] font-semibold text-[#172033]">
                  Layers &amp; All Systems
                </span>
              </div>
              {layersExpanded ? (
                <ChevronUp className="h-4 w-4 text-[#525F73]" />
              ) : (
                <ChevronDown className="h-4 w-4 text-[#525F73]" />
              )}
            </button>

            {layersExpanded ? (
              <div className="mt-3 space-y-3 border-t border-[#D6E3FB] pt-3">
                {/* Active Layers */}
                <div className="space-y-2">
                  {layers.map((layer) => (
                    <div
                      key={layer.id}
                      className={`rounded-xl border p-2 ${
                        layer.visible
                          ? 'border-[#D6E3FB] bg-[#EAF2FF]/60'
                          : 'border-transparent bg-[#F7F9FC]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-[11.5px] font-semibold text-[#172033]">
                          {resolveLocalizedText(layer.name, locale)}
                        </p>
                        <button
                          type="button"
                          onClick={() => onToggleLayerVisibility(layer.id)}
                          aria-pressed={layer.visible}
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md ${
                            layer.visible
                              ? 'bg-[#2563EB]/12 text-[#2563EB]'
                              : 'bg-white text-[#68758A]'
                          }`}
                        >
                          {layer.visible ? (
                            <Eye className="h-3.5 w-3.5" />
                          ) : (
                            <EyeOff className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                      <div className="mt-1.5 flex items-center gap-2">
                        <input
                          type="range"
                          aria-label={`${resolveLocalizedText(layer.name, locale)} opacity`}
                          min={10}
                          max={100}
                          step={5}
                          disabled={!layer.visible}
                          value={Math.round(layer.opacity * 100)}
                          onChange={(event) =>
                            onChangeLayerOpacity(
                              layer.id,
                              Number(event.target.value) / 100,
                            )
                          }
                          className="h-1.5 flex-1 rounded-full bg-white accent-[#2563EB] disabled:opacity-35"
                        />
                        <span className="w-8 text-right font-mono text-[10.5px] font-medium text-[#2563EB] tabular-nums">
                          {Math.round(layer.opacity * 100)}%
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                {/* All 6 Organ Systems Status */}
                <div className="space-y-1 border-t border-[#D6E3FB] pt-2.5">
                  {systems.map((system) => {
                    const isActive = activeSystemId === system.id;
                    return (
                      <button
                        key={system.id}
                        type="button"
                        onClick={() => onSelectSystem(system.id)}
                        className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors ${
                          isActive
                            ? 'bg-[#EAF2FF] font-semibold text-[#002A78] ring-1 ring-[#2563EB]/35'
                            : 'text-[#525F73] hover:bg-[#F7F9FC] hover:text-[#172033]'
                        }`}
                      >
                        <span className="font-medium">
                          {resolveLocalizedText(system.name, locale)}
                        </span>
                        <span
                          className={`font-mono text-[10px] font-medium ${
                            system.assetStatus === 'verified'
                              ? 'text-[#2563EB]'
                              : 'text-[#68758A]'
                          }`}
                        >
                          {system.assetStatus === 'verified'
                            ? '3D Live'
                            : 'Pending'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}
          </div>

          {/* Collapsible Muscle Group Visibility Toggles (when Muscular active) */}
          {isMuscularActive ? (
            <div className="rounded-2xl border border-[#D6E3FB] bg-white/95 p-3.5 text-[#172033] shadow-[0_8px_28px_rgba(16,28,44,0.16)] backdrop-blur-md">
              <button
                type="button"
                onClick={() => setGroupsExpanded((v) => !v)}
                aria-expanded={groupsExpanded}
                className="flex w-full items-center justify-between text-left"
              >
                <span className="text-[12.5px] font-semibold text-[#172033]">
                  Muscle Groups (18)
                </span>
                {groupsExpanded ? (
                  <ChevronUp className="h-4 w-4 text-[#525F73]" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-[#525F73]" />
                )}
              </button>

              {groupsExpanded ? (
                <div className="aetheris-scroll mt-2.5 max-h-48 space-y-1 overflow-y-auto pr-0.5">
                  {MUSCLE_GROUP_IDS.map((groupId) => {
                    const isHidden = hiddenMuscleGroups.includes(groupId);
                    return (
                      <button
                        key={groupId}
                        type="button"
                        onClick={() => onToggleMuscleGroupVisibility(groupId)}
                        aria-pressed={!isHidden}
                        className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[11px] font-medium transition-colors ${
                          isHidden
                            ? 'bg-[#F7F9FC] text-[#8A96AA] line-through'
                            : 'bg-[#F7F9FC] text-[#172033] hover:bg-[#EAF2FF] hover:text-[#002A78]'
                        }`}
                      >
                        <span className="truncate">
                          {MUSCLE_GROUP_LABELS[groupId]}
                        </span>
                        {isHidden ? (
                          <EyeOff className="h-3 w-3 shrink-0 text-[#8A96AA]" />
                        ) : (
                          <Eye className="h-3 w-3 shrink-0 text-[#2563EB]" />
                        )}
                      </button>
                    );
                  })}
                </div>
              ) : null}
            </div>
          ) : null}
        </>
      ) : null}

      {/* Mode 2: Muscle Action Learning */}
      {learningMode === 'actions' && isMuscularActive ? (
        <MuscleActionsPanel
          selectedMeshName={selectedMeshName}
          locale={locale}
          onSelectMuscle={onSelectStructure}
        />
      ) : null}

      {/* Mode 3: Guided Learning Tracks (Muscular or Skeletal) */}
      {learningMode === 'guided' ? (
        isMuscularActive ? (
          <div className="rounded-2xl border border-[#D6E3FB] bg-white/95 p-3.5 text-[#172033] shadow-[0_8px_28px_rgba(16,28,44,0.16)] backdrop-blur-md">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#2563EB]">
              Guided Myology Tracks ({muscularGuidedTracks.length})
            </p>
            <div className="aetheris-scroll mt-2 max-h-40 space-y-1.5 overflow-y-auto pr-0.5">
              {muscularGuidedTracks.map((track) => {
                const isSelected = activeMuscularTrack?.id === track.id;
                const isCompleted =
                  muscularProgress.completedGuidedTrackIds.includes(track.id);
                return (
                  <button
                    key={track.id}
                    type="button"
                    onClick={() => onSelectMuscularGuidedTrack(track.id)}
                    className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition-colors ${
                      isSelected
                        ? 'border-[#2563EB] bg-[#EAF2FF] text-[#002A78]'
                        : 'border-[#D6E3FB] bg-[#F7F9FC] text-[#172033] hover:bg-[#EAF2FF]/60'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold">
                        {resolveLocalizedText(track.title, locale)}
                      </p>
                      <p className="text-[10.5px] text-[#525F73]">
                        {track.category} · {track.steps.length} steps
                      </p>
                    </div>
                    {isCompleted ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15803D]" />
                    ) : null}
                  </button>
                );
              })}
            </div>

            {activeMuscularTrack && currentMuscularStep ? (
              <div className="mt-3 space-y-2.5 border-t border-[#D6E3FB] pt-3">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-mono font-medium text-[#2563EB]">
                    Step {activeMuscularStepIndex + 1} /{' '}
                    {activeMuscularTrack.steps.length}
                  </span>
                  <span className="font-mono text-[10.5px] text-[#525F73]">
                    {Math.round(
                      ((activeMuscularStepIndex + 1) /
                        activeMuscularTrack.steps.length) *
                        100,
                    )}
                    %
                  </span>
                </div>

                <div className="h-1.5 overflow-hidden rounded-full bg-[#EAF2FF]">
                  <div
                    className="h-full rounded-full bg-[#2563EB] transition-[width] duration-300"
                    style={{
                      width: `${((activeMuscularStepIndex + 1) / activeMuscularTrack.steps.length) * 100}%`,
                    }}
                  />
                </div>

                <p className="text-xs font-semibold text-[#172033]">
                  {resolveLocalizedText(currentMuscularStep.focusPrompt, locale)}
                </p>
                <p className="text-[11.5px] leading-relaxed text-[#525F73]">
                  {resolveLocalizedText(currentMuscularStep.explanation, locale)}
                </p>

                <div className="rounded-xl border border-[#D6E3FB] bg-[#F7F9FC] p-2.5">
                  <p className="font-mono text-[9.5px] font-semibold uppercase tracking-wider text-[#525F73]">
                    Learning Objectives
                  </p>
                  <ul className="mt-1 space-y-1 text-[11px] text-[#172033]">
                    {resolveLocalizedList(
                      activeMuscularTrack.learningObjectives,
                      locale,
                    ).map((obj) => (
                      <li key={obj}>• {obj}</li>
                    ))}
                  </ul>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={activeMuscularStepIndex <= 0}
                    onClick={() =>
                      onGoToMuscularGuidedStep(activeMuscularStepIndex - 1)
                    }
                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl border border-[#D6E3FB] bg-[#F7F9FC] py-1.5 text-xs font-semibold text-[#172033] hover:bg-[#EAF2FF] hover:text-[#002A78] disabled:opacity-35"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    <span>Prev</span>
                  </button>
                  <button
                    type="button"
                    disabled={
                      activeMuscularStepIndex >=
                      activeMuscularTrack.steps.length - 1
                    }
                    onClick={() =>
                      onGoToMuscularGuidedStep(activeMuscularStepIndex + 1)
                    }
                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-[#2563EB] py-1.5 text-xs font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-35"
                  >
                    <span>Next</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        ) : (
          <div className="rounded-2xl border border-[#D6E3FB] bg-white/95 p-3.5 text-[#172033] shadow-[0_8px_28px_rgba(16,28,44,0.16)] backdrop-blur-md">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#2563EB]">
              Guided Osteology Tracks
            </p>
            <div className="mt-2 space-y-1.5">
              {guidedTracks.map((track) => {
                const isSelected = activeTrack?.id === track.id;
                const isCompleted = progress.completedGuidedTrackIds.includes(
                  track.id,
                );
                return (
                  <button
                    key={track.id}
                    type="button"
                    onClick={() => onSelectGuidedTrack(track.id)}
                    className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition-colors ${
                      isSelected
                        ? 'border-[#2563EB] bg-[#EAF2FF] text-[#002A78]'
                        : 'border-[#D6E3FB] bg-[#F7F9FC] text-[#172033] hover:bg-[#EAF2FF]/60'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold">
                        {resolveLocalizedText(track.title, locale)}
                      </p>
                      <p className="text-[10.5px] text-[#525F73]">
                        {track.steps.length} structures
                      </p>
                    </div>
                    {isCompleted ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15803D]" />
                    ) : null}
                  </button>
                );
              })}
            </div>

            {activeTrack && currentGuidedStep ? (
              <div className="mt-3.5 space-y-3 border-t border-[#D6E3FB] pt-3">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-mono font-medium text-[#2563EB]">
                    Step {activeStepIndex + 1} / {activeTrack.steps.length}
                  </span>
                  <span className="font-mono text-[#525F73]">
                    {currentGuidedStep.glbNodeName}
                  </span>
                </div>

                <p className="text-xs leading-relaxed text-[#172033]">
                  {resolveLocalizedText(currentGuidedStep.focusPrompt, locale)}
                </p>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={activeStepIndex <= 0}
                    onClick={() => onGoToGuidedStep(activeStepIndex - 1)}
                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl border border-[#D6E3FB] bg-[#F7F9FC] py-1.5 text-xs font-semibold text-[#172033] hover:bg-[#EAF2FF] hover:text-[#002A78] disabled:opacity-35"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    <span>Prev</span>
                  </button>
                  <button
                    type="button"
                    disabled={activeStepIndex >= activeTrack.steps.length - 1}
                    onClick={() => onGoToGuidedStep(activeStepIndex + 1)}
                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-[#2563EB] py-1.5 text-xs font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-35"
                  >
                    <span>Next</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        )
      ) : null}

      {/* Mode 4: 3D Identification Spotter Quiz */}
      {learningMode === 'quiz' && quizRound ? (
        <div className="rounded-2xl border border-[#D6E3FB] bg-white/95 p-4 text-[#172033] shadow-[0_8px_28px_rgba(16,28,44,0.16)] backdrop-blur-md">
          <div className="flex items-center justify-between">
            <span className="rounded-full bg-[#EAF2FF] px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#002A78]">
              {quizRound.system === 'muscular'
                ? '3D Muscular Quiz'
                : '3D Skeletal Quiz'}
            </span>
            <span className="font-mono text-[11px] font-medium text-[#525F73] tabular-nums">
              Score:{' '}
              {quizRound.system === 'muscular'
                ? `${muscularProgress.quizCorrect}/${muscularProgress.quizAttempts}`
                : `${progress.quizCorrect}/${progress.quizAttempts}`}
            </span>
          </div>

          {quizRound.system === 'muscular' ? (
            <div className="mt-2.5 grid grid-cols-3 gap-1 rounded-xl border border-[#D6E3FB] bg-[#F7F9FC] p-0.5">
              {DIFFICULTIES.map((level) => (
                <button
                  key={level}
                  type="button"
                  onClick={() => onChangeQuizDifficulty(level)}
                  className={`rounded-lg py-1 text-[10.5px] font-semibold transition-colors ${
                    quizDifficulty === level
                      ? 'bg-[#2563EB] text-white'
                      : 'text-[#525F73] hover:bg-white hover:text-[#172033]'
                  }`}
                >
                  {QUIZ_DIFFICULTY_LABELS[level]}
                </button>
              ))}
            </div>
          ) : null}

          <p className="mt-3 text-xs text-[#525F73]">
            Rotate or zoom the 3D model and click:
          </p>
          <p className="mt-1 font-display text-[18px] leading-snug text-[#172033]">
            {quizRound.targetLabel}
          </p>

          {quizRound.status === 'correct' ? (
            <div className="mt-3 space-y-1.5 rounded-xl border border-[#15803D]/25 bg-[#DCFCE7] p-3 text-xs text-[#14532D]">
              <div className="flex items-center gap-1.5 font-semibold">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15803D]" />
                <span>Correct!</span>
              </div>
              {quizRound.explanation ? (
                <p className="text-[11px] leading-relaxed text-[#14532D]/90">
                  {quizRound.explanation}
                </p>
              ) : null}
            </div>
          ) : quizRound.status === 'incorrect' ? (
            <div className="mt-3 space-y-1 rounded-xl border border-[#BA1A1A]/25 bg-[#FFDAD6] p-3 text-xs text-[#410002]">
              <div className="flex items-center gap-1.5 font-semibold">
                <XCircle className="h-4 w-4 shrink-0 text-[#BA1A1A]" />
                <span>Not quite — check left vs. right and try again.</span>
              </div>
              {quizRound.explanation ? (
                <p className="text-[11px] leading-relaxed text-[#410002]/90">
                  Hint: {quizRound.explanation}
                </p>
              ) : null}
            </div>
          ) : (
            <p className="mt-3 rounded-xl border border-[#D6E3FB] bg-[#F7F9FC] px-3 py-2 text-[11px] text-[#525F73]">
              Tip: Anatomical Left is on the viewer&apos;s right in anterior
              view ({SKELETAL_REGION_LABELS['upper-limb']} /{' '}
              {SKELETAL_REGION_LABELS['lower-limb']}).
            </p>
          )}

          <div className="mt-3.5 flex items-center gap-2">
            <button
              type="button"
              onClick={onRevealQuizAnswer}
              className="flex-1 rounded-xl border border-[#D6E3FB] bg-[#F7F9FC] py-2 text-xs font-semibold text-[#172033] transition-colors hover:bg-[#EAF2FF] hover:text-[#002A78]"
            >
              Reveal &amp; Focus
            </button>
            <button
              type="button"
              onClick={onNextQuizQuestion}
              className="flex-1 rounded-xl bg-[#2563EB] py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1D4ED8]"
            >
              Next {quizRound.system === 'muscular' ? 'Muscle' : 'Bone'}
            </button>
          </div>
        </div>
      ) : null}
      </>
      ) : null}
    </aside>
  );
});

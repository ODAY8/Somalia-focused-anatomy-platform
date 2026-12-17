import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useGLTF } from '@react-three/drei';
import {
  DEFAULT_ANATOMY_VIEW_MODE,
  getAssetConfig,
  getMarrowContextAssetConfig,
  MARROW_LO_MODEL_URLS,
} from '@/assets/anatomy';
import {
  FEMALE_GUIDED_SKELETAL_TRACKS,
  GUIDED_SKELETAL_TRACKS,
  MUSCULAR_GUIDED_TRACKS,
  MUSCULAR_MESH_BY_NODE,
  type DuFemaleTissueCategory,
} from '../data';
import {
  anatomyAssetService,
  canOverlayCoordinateFrames,
  getVerifiedFemaleSkeletalQuizCandidates,
  getVerifiedMuscularQuizCandidates,
  getVerifiedQuizCandidates,
  isDuFemaleLowerExtremityNode,
  isDuFemaleMuscleNode,
  isMarrowIndexedNode,
  isRegisteredMuscularMesh,
  releaseAnatomyAsset,
  resolveAssetCoordinateFrame,
  resolveDuFemaleStructure,
  resolveMarrowStructure,
  resolveMuscularStructure,
  resolveSkeletalStructure,
  validateLocalModelFile,
} from '../services';
import type {
  ActiveAnatomyModelSource,
  AnatomicalAssetConfig,
  AnatomicalLayer,
  AnatomicalRepresentation,
  AnatomicalSystemId,
  AnatomyLearningMode,
  AnatomyViewMode,
  CameraActionCommand,
  CameraActionType,
  CameraViewPreset,
  MuscleGroupId,
  QuizDifficulty,
  SelectedMeshTelemetry,
} from '../types';
import { useMuscularProgress } from './useMuscularProgress';
import { useSkeletalProgress } from './useSkeletalProgress';

export type MaleMarrowOverlayKey =
  | 'organs'
  | 'lymphoid'
  | 'nervous'
  | 'ligaments'
  | 'skin';

export type FemaleMarrowOverlayKey =
  | 'skeletalContext'
  | 'organs'
  | 'nervous'
  | 'ligaments'
  | 'skin';

export interface MaleMarrowOverlaySetting {
  readonly enabled: boolean;
  readonly opacity: number;
}

export type MaleMarrowOverlayState = Readonly<
  Record<MaleMarrowOverlayKey, MaleMarrowOverlaySetting>
>;

export type FemaleMarrowOverlayState = Readonly<
  Record<FemaleMarrowOverlayKey, MaleMarrowOverlaySetting>
>;

export interface MarrowOverlayLayerMountDescriptor {
  readonly id: string;
  readonly config: AnatomicalAssetConfig;
  readonly sourceUrlOverride?: string;
  readonly opacity: number;
  readonly releaseOnUnmount: boolean;
}

export const DEFAULT_MALE_MARROW_OVERLAY_STATE: MaleMarrowOverlayState = {
  organs: { enabled: false, opacity: 1 },
  lymphoid: { enabled: false, opacity: 1 },
  nervous: { enabled: false, opacity: 1 },
  ligaments: { enabled: false, opacity: 1 },
  skin: { enabled: false, opacity: 0.22 },
} as const;

export const DEFAULT_FEMALE_MARROW_OVERLAY_STATE: FemaleMarrowOverlayState = {
  skeletalContext: { enabled: false, opacity: 1 },
  organs: { enabled: false, opacity: 1 },
  nervous: { enabled: false, opacity: 1 },
  ligaments: { enabled: false, opacity: 1 },
  skin: { enabled: false, opacity: 0.22 },
} as const;

const MALE_MARROW_OVERLAY_URLS: Readonly<Record<MaleMarrowOverlayKey, string>> =
  {
    organs: MARROW_LO_MODEL_URLS.maleOrgans,
    lymphoid: MARROW_LO_MODEL_URLS.maleLymphoid,
    nervous: MARROW_LO_MODEL_URLS.maleNervous,
    ligaments: MARROW_LO_MODEL_URLS.maleLigaments,
    skin: MARROW_LO_MODEL_URLS.maleSkin,
  };

const FEMALE_MARROW_OVERLAY_URLS: Readonly<
  Record<FemaleMarrowOverlayKey, string>
> = {
  skeletalContext: MARROW_LO_MODEL_URLS.femaleSkeletalContext,
  organs: MARROW_LO_MODEL_URLS.femaleOrgans,
  nervous: MARROW_LO_MODEL_URLS.femaleNervous,
  ligaments: MARROW_LO_MODEL_URLS.femaleLigaments,
  skin: MARROW_LO_MODEL_URLS.femaleSkin,
};

export interface UseAnatomyLabOptions {
  readonly initialSystemId?: AnatomicalSystemId | 'all';
}

export interface QuizRoundState {
  readonly system: 'skeletal' | 'muscular';
  readonly targetNodeName: string;
  readonly targetLabel: string;
  readonly difficulty?: QuizDifficulty;
  readonly explanation?: string;
  readonly status: 'awaiting-answer' | 'correct' | 'incorrect';
  readonly lastAttemptedNodeName: string | null;
}

/**
 * Unified state controller for both the Skeletal and Muscular 3D Anatomy Lab
 * (plus Combined Skeletal + Muscular overlay). Preserves all skeletal functionality
 * while adding muscular layer/group visibility, Muscle Action learning, progressive
 * muscular quizzes, and cross-system Related Bone navigation.
 */
export function useAnatomyLab(options: UseAnatomyLabOptions = {}) {
  const registeredModel = useMemo(
    () => anatomyAssetService.getRegisteredModel(),
    [],
  );
  const registeredMuscularModel = useMemo(
    () => anatomyAssetService.getRegisteredMuscularModel(),
    [],
  );
  const systems = useMemo(() => anatomyAssetService.getSystems(), []);

  const skeletalQuizCandidates = useMemo(
    () => getVerifiedQuizCandidates('en'),
    [],
  );
  const femaleSkeletalQuizCandidates = useMemo(
    () => getVerifiedFemaleSkeletalQuizCandidates('en'),
    [],
  );

  const {
    progress,
    recordInspectedNode,
    recordGuidedTrackCompleted,
    recordQuizAttempt,
    resetProgress,
  } = useSkeletalProgress();

  const {
    muscularProgress,
    recordInspectedMuscle,
    recordMuscularTrackCompleted,
    recordMuscularQuizAttempt,
    resetMuscularProgress,
  } = useMuscularProgress();

  const initialSystem = options.initialSystemId ?? 'skeletal';

  const [activeSystemId, setActiveSystemId] = useState<
    AnatomicalSystemId | 'all'
  >(initialSystem);
  const [viewMode, setViewModeState] = useState<AnatomyViewMode>(
    DEFAULT_ANATOMY_VIEW_MODE,
  );
  const [combinedMode, setCombinedMode] = useState<boolean>(
    initialSystem === 'all',
  );
  const [cameraPreset, setCameraPreset] =
    useState<CameraViewPreset>('anterior');
  const [presetVersion, setPresetVersion] = useState(0);
  const [cameraCommand, setCameraCommand] =
    useState<CameraActionCommand | null>(null);

  const [autoRotate, setAutoRotate] = useState(false);
  const [showReferenceGrid, setShowReferenceGrid] = useState(true);
  const [showAnatomicalAxes, setShowAnatomicalAxes] = useState(false);
  const [wireframeMode, setWireframeMode] = useState(false);

  const [layers, setLayers] = useState<readonly AnatomicalLayer[]>(() =>
    anatomyAssetService.getDefaultLayers().map((layer) => ({
      ...layer,
      visible:
        initialSystem === 'all'
          ? layer.systemId === 'skeletal' || layer.systemId === 'muscular'
          : layer.systemId === initialSystem,
    })),
  );

  // Muscular group visibility overrides (empty = all 18 groups visible)
  const [hiddenMuscleGroups, setHiddenMuscleGroups] = useState<
    readonly MuscleGroupId[]
  >([]);

  // Regional DU Female Lower-Extremity visibility & filter controls
  const [duCategoryState, setDuCategoryState] = useState<
    Readonly<Record<DuFemaleTissueCategory, { readonly visible: boolean; readonly opacity: number }>>
  >({
    muscle: { visible: true, opacity: 1 },
    bone: { visible: true, opacity: 1 },
    cartilage: { visible: true, opacity: 1 },
    ligament: { visible: true, opacity: 1 },
  });
  const [duLateralityFilter, setDuLateralityFilter] = useState<
    'all' | 'left' | 'right'
  >('all');
  const [duDepthFilter, setDuDepthFilter] = useState<
    'all' | 'superficial' | 'deep'
  >('all');

  // Stage 3B/3C: Male & Female Marrow .lo multi-system overlay states (strictly lazy, all off initially)
  const [maleMarrowOverlays, setMaleMarrowOverlays] =
    useState<MaleMarrowOverlayState>(DEFAULT_MALE_MARROW_OVERLAY_STATE);
  const [femaleMarrowOverlays, setFemaleMarrowOverlays] =
    useState<FemaleMarrowOverlayState>(DEFAULT_FEMALE_MARROW_OVERLAY_STATE);
  const [extraSystemMeshCounts, setExtraSystemMeshCounts] = useState<
    Readonly<Record<string, number>>
  >({});
  const [loadingExtraSystemIds, setLoadingExtraSystemIds] = useState<
    readonly string[]
  >([]);

  // Selected, isolated, and individually hidden meshes (non-destructive).
  // Hover highlighting is handled imperatively inside AnatomyViewer to avoid full-app re-renders.
  const [selectedMesh, setSelectedMeshState] =
    useState<SelectedMeshTelemetry | null>(null);
  const [isolatedMeshName, setIsolatedMeshName] = useState<string | null>(null);
  const [hiddenMeshNames, setHiddenMeshNames] = useState<readonly string[]>([]);

  // Learning modes: Explore | Actions | Guided | Quiz
  const [learningMode, setLearningModeState] =
    useState<AnatomyLearningMode>('explore');
  const [activeTrackId, setActiveTrackId] = useState<string>(
    GUIDED_SKELETAL_TRACKS[0]?.id ?? '',
  );
  const [activeStepIndex, setActiveStepIndex] = useState<number>(0);
  const [activeFemaleTrackId, setActiveFemaleTrackId] = useState<string>(
    FEMALE_GUIDED_SKELETAL_TRACKS[0]?.id ?? '',
  );
  const [activeFemaleStepIndex, setActiveFemaleStepIndex] = useState<number>(0);
  const [activeMuscularTrackId, setActiveMuscularTrackId] = useState<string>(
    MUSCULAR_GUIDED_TRACKS[0]?.id ?? '',
  );
  const [activeMuscularStepIndex, setActiveMuscularStepIndex] =
    useState<number>(0);

  const [quizDifficulty, setQuizDifficulty] =
    useState<QuizDifficulty>('foundational');
  const [quizRound, setQuizRound] = useState<QuizRoundState | null>(null);

  const [skeletalMeshCount, setSkeletalMeshCount] = useState<number>(0);
  const [muscularMeshCount, setMuscularMeshCount] = useState<number>(0);
  const [isSkeletalLoading, setIsSkeletalLoading] = useState<boolean>(
    initialSystem === 'skeletal' || initialSystem === 'all',
  );
  const [isMuscularLoading, setIsMuscularLoading] = useState<boolean>(
    initialSystem === 'muscular' || initialSystem === 'all',
  );
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [localUploadSource, setLocalUploadSource] =
    useState<ActiveAnatomyModelSource | null>(null);
  const [femaleLocalUploadSource, setFemaleLocalUploadSource] =
    useState<ActiveAnatomyModelSource | null>(null);
  const [femaleSelectedMesh, setFemaleSelectedMesh] =
    useState<SelectedMeshTelemetry | null>(null);

  const objectUrlRef = useRef<string | null>(null);
  const femaleObjectUrlRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) {
        useGLTF.clear(objectUrlRef.current);
        URL.revokeObjectURL(objectUrlRef.current);
      }
      if (femaleObjectUrlRef.current) {
        useGLTF.clear(femaleObjectUrlRef.current);
        URL.revokeObjectURL(femaleObjectUrlRef.current);
      }
    };
  }, []);

  const activeRepresentation: AnatomicalRepresentation =
    viewMode === 'female' ? 'female' : 'male';

  const activeSingleSystemId: AnatomicalSystemId =
    activeSystemId === 'all' ? 'skeletal' : activeSystemId;

  const skeletalAssetConfig = useMemo(
    () => getAssetConfig('skeletal', activeRepresentation),
    [activeRepresentation],
  );
  const muscularAssetConfig = useMemo(
    () => getAssetConfig('muscular', activeRepresentation),
    [activeRepresentation],
  );
  const maleActiveConfig = useMemo(
    () => getAssetConfig(activeSingleSystemId, 'male'),
    [activeSingleSystemId],
  );
  const femaleActiveConfig = useMemo(
    () => getAssetConfig(activeSingleSystemId, 'female'),
    [activeSingleSystemId],
  );

  const isFemaleAssetAvailableForCurrentSystem = Boolean(
    femaleLocalUploadSource?.url ||
      femaleActiveConfig?.status === 'available',
  );

  // Determine which verified 3D assets should be mounted (lazy on-demand, representation-aware)
  const isFemaleMuscularPending =
    viewMode === 'female' &&
    activeSystemId === 'muscular' &&
    !femaleLocalUploadSource?.url &&
    !muscularAssetConfig?.assetPath;

  const activeMaleMarrowMounts: readonly MarrowOverlayLayerMountDescriptor[] =
    useMemo(() => {
      if (viewMode !== 'male' || Boolean(localUploadSource)) {
        return [];
      }
      const mounts: MarrowOverlayLayerMountDescriptor[] = [];

      const organsCfg = getAssetConfig('organs', 'male');
      if (maleMarrowOverlays.organs.enabled && organsCfg?.assetPath) {
        mounts.push({
          id: 'organs',
          config: organsCfg,
          opacity: maleMarrowOverlays.organs.opacity,
          releaseOnUnmount: true,
        });
      }

      const lymphoidSub = organsCfg?.subLayerAssetPaths?.find(
        (sub) => sub.id === 'lymphoid-male',
      );
      if (maleMarrowOverlays.lymphoid.enabled && organsCfg && lymphoidSub) {
        mounts.push({
          id: 'lymphoid',
          config: {
            ...organsCfg,
            id: 'lymphoid-male',
            systemId: 'lymphatic',
            assetPath: lymphoidSub.assetPath,
            meshCount: lymphoidSub.nodeCount ?? 21,
            sha256: lymphoidSub.sha256,
          },
          sourceUrlOverride: lymphoidSub.assetPath,
          opacity: maleMarrowOverlays.lymphoid.opacity,
          releaseOnUnmount: true,
        });
      }

      const nervousCfg = getAssetConfig('nervous', 'male');
      if (maleMarrowOverlays.nervous.enabled && nervousCfg?.assetPath) {
        mounts.push({
          id: 'nervous',
          config: nervousCfg,
          opacity: maleMarrowOverlays.nervous.opacity,
          releaseOnUnmount: true,
        });
      }

      const ligamentsCfg = getAssetConfig('ligaments', 'male');
      if (maleMarrowOverlays.ligaments.enabled && ligamentsCfg?.assetPath) {
        mounts.push({
          id: 'ligaments',
          config: ligamentsCfg,
          opacity: maleMarrowOverlays.ligaments.opacity,
          releaseOnUnmount: true,
        });
      }

      const skinCfg = getAssetConfig('integumentary', 'male');
      if (maleMarrowOverlays.skin.enabled && skinCfg?.assetPath) {
        mounts.push({
          id: 'skin',
          config: skinCfg,
          opacity: maleMarrowOverlays.skin.opacity,
          releaseOnUnmount: true,
        });
      }

      return mounts;
    }, [localUploadSource, maleMarrowOverlays, viewMode]);

  const activeFemaleMarrowMounts: readonly MarrowOverlayLayerMountDescriptor[] =
    useMemo(() => {
      if (viewMode !== 'female' || Boolean(femaleLocalUploadSource)) {
        return [];
      }
      const mounts: MarrowOverlayLayerMountDescriptor[] = [];

      const skelCtxCfg = getMarrowContextAssetConfig(
        'skeletal-female-marrow-context',
      );
      if (femaleMarrowOverlays.skeletalContext.enabled && skelCtxCfg?.assetPath) {
        mounts.push({
          id: 'female-skeletalContext',
          config: skelCtxCfg,
          opacity: femaleMarrowOverlays.skeletalContext.opacity,
          releaseOnUnmount: true,
        });
      }

      const organsCfg = getAssetConfig('organs', 'female');
      if (femaleMarrowOverlays.organs.enabled && organsCfg?.assetPath) {
        mounts.push({
          id: 'female-organs',
          config: organsCfg,
          opacity: femaleMarrowOverlays.organs.opacity,
          releaseOnUnmount: true,
        });
      }

      const nervousCfg = getAssetConfig('nervous', 'female');
      if (femaleMarrowOverlays.nervous.enabled && nervousCfg?.assetPath) {
        mounts.push({
          id: 'female-nervous',
          config: nervousCfg,
          opacity: femaleMarrowOverlays.nervous.opacity,
          releaseOnUnmount: true,
        });
      }

      const ligamentsCfg = getAssetConfig('ligaments', 'female');
      if (femaleMarrowOverlays.ligaments.enabled && ligamentsCfg?.assetPath) {
        mounts.push({
          id: 'female-ligaments',
          config: ligamentsCfg,
          opacity: femaleMarrowOverlays.ligaments.opacity,
          releaseOnUnmount: true,
        });
      }

      const skinCfg = getAssetConfig('integumentary', 'female');
      if (femaleMarrowOverlays.skin.enabled && skinCfg?.assetPath) {
        mounts.push({
          id: 'female-skin',
          config: skinCfg,
          opacity: femaleMarrowOverlays.skin.opacity,
          releaseOnUnmount: true,
        });
      }

      return mounts;
    }, [femaleLocalUploadSource, femaleMarrowOverlays, viewMode]);

  const activeMaleMarrowOverlayKeys = useMemo(
    () => activeMaleMarrowMounts.map((m) => m.id as MaleMarrowOverlayKey),
    [activeMaleMarrowMounts],
  );

  const activeFemaleMarrowOverlayKeys = useMemo(
    () =>
      activeFemaleMarrowMounts.map(
        (m) => m.id.replace(/^female-/, '') as FemaleMarrowOverlayKey,
      ),
    [activeFemaleMarrowMounts],
  );

  const hasActiveMaleMarrowOverlays = activeMaleMarrowMounts.length > 0;
  const hasActiveFemaleMarrowOverlays = activeFemaleMarrowMounts.length > 0;

  const activeExtraSystemMounts: readonly MarrowOverlayLayerMountDescriptor[] =
    viewMode === 'female' ? activeFemaleMarrowMounts : activeMaleMarrowMounts;

  // Strictly separate Female Marrow multi-system mode (marrow-female-standing-v1)
  // from CC BY 4.0 HRA skeletal-female.glb (hra-female-pelvis-spine-v1) and
  // CC BY 4.0 DU muscular-female-lower-limb.glb (du-vhf-lower-extremity-v1).
  const isFemaleDuMuscularActive =
    viewMode === 'female' &&
    !hasActiveFemaleMarrowOverlays &&
    activeSystemId === 'muscular' &&
    !femaleLocalUploadSource?.url &&
    muscularAssetConfig?.meshMappingKey === 'muscular-female-du-128';

  const shouldRenderSkeletal =
    !localUploadSource &&
    !(viewMode === 'female' && femaleLocalUploadSource) &&
    !hasActiveFemaleMarrowOverlays &&
    viewMode !== 'compare' &&
    !isFemaleMuscularPending &&
    Boolean(skeletalAssetConfig?.assetPath) &&
    (activeSystemId === 'skeletal' ||
      activeSystemId === 'all' ||
      (activeSystemId === 'muscular' && combinedMode) ||
      hasActiveMaleMarrowOverlays);

  const shouldRenderMuscular =
    !localUploadSource &&
    !(viewMode === 'female' && femaleLocalUploadSource) &&
    !hasActiveFemaleMarrowOverlays &&
    viewMode !== 'compare' &&
    Boolean(muscularAssetConfig?.assetPath) &&
    (activeSystemId === 'muscular' || activeSystemId === 'all');

  const isMuscularContextActive =
    activeSystemId === 'muscular' ||
    (activeSystemId === 'all' &&
      (selectedMesh
        ? isRegisteredMuscularMesh(selectedMesh.meshNodeName)
        : true));

  const modelSource: ActiveAnatomyModelSource = useMemo(() => {
    if (localUploadSource) {
      return localUploadSource;
    }
    if (viewMode === 'female') {
      if (femaleLocalUploadSource) {
        return femaleLocalUploadSource;
      }
      if (hasActiveFemaleMarrowOverlays) {
        const n = activeFemaleMarrowMounts.length;
        const firstUrl = activeFemaleMarrowMounts[0]?.config.assetPath ?? null;
        return {
          mode: 'configured-url',
          url: firstUrl,
          fileName: `${n} Female Marrow .lo layer${n === 1 ? '' : 's'}`,
        };
      }
      const femalePath =
        activeSystemId === 'muscular'
          ? muscularAssetConfig?.assetPath ?? null
          : skeletalAssetConfig?.assetPath ?? null;
      return {
        mode: femalePath ? 'configured-url' : 'none',
        url: femalePath,
        fileName: femalePath ? (femalePath.split('/').pop() ?? null) : null,
      };
    }
    if (shouldRenderMuscular && shouldRenderSkeletal) {
      return {
        mode: 'configured-url',
        url: muscularAssetConfig?.assetPath ?? null,
        fileName: 'skeletal.glb + muscular.glb',
      };
    }
    if (shouldRenderMuscular) {
      return {
        mode: 'configured-url',
        url: muscularAssetConfig?.assetPath ?? null,
        fileName:
          muscularAssetConfig?.assetPath?.split('/').pop() ?? 'muscular.glb',
      };
    }
    if (hasActiveMaleMarrowOverlays && skeletalAssetConfig?.assetPath) {
      const n = activeMaleMarrowMounts.length;
      return {
        mode: 'configured-url',
        url: skeletalAssetConfig.assetPath,
        fileName: `skeletal.glb + ${n} Marrow .lo layer${n === 1 ? '' : 's'}`,
      };
    }
    return {
      mode: skeletalAssetConfig?.assetPath ? 'configured-url' : 'none',
      url: skeletalAssetConfig?.assetPath ?? null,
      fileName: skeletalAssetConfig?.assetPath
        ? (skeletalAssetConfig.assetPath.split('/').pop() ?? null)
        : null,
    };
  }, [
    activeFemaleMarrowMounts,
    activeMaleMarrowMounts.length,
    activeSystemId,
    femaleLocalUploadSource,
    hasActiveFemaleMarrowOverlays,
    hasActiveMaleMarrowOverlays,
    localUploadSource,
    muscularAssetConfig?.assetPath,
    shouldRenderMuscular,
    shouldRenderSkeletal,
    skeletalAssetConfig?.assetPath,
    viewMode,
  ]);

  const activeExtraMeshCount = useMemo(
    () =>
      activeExtraSystemMounts.reduce(
        (sum, mount) => sum + (extraSystemMeshCounts[mount.id] ?? 0),
        0,
      ),
    [activeExtraSystemMounts, extraSystemMeshCounts],
  );

  const loadedMeshCount = localUploadSource
    ? skeletalMeshCount
    : (shouldRenderSkeletal ? skeletalMeshCount : 0) +
      (shouldRenderMuscular ? muscularMeshCount : 0) +
      activeExtraMeshCount;

  const isModelLoading = localUploadSource
    ? isSkeletalLoading
    : (shouldRenderSkeletal && isSkeletalLoading) ||
      (shouldRenderMuscular && isMuscularLoading) ||
      loadingExtraSystemIds.length > 0;

  const filteredLayers = useMemo(() => {
    if (activeSystemId === 'all' || combinedMode) {
      return layers.filter(
        (layer) =>
          layer.systemId === 'skeletal' || layer.systemId === 'muscular',
      );
    }
    return layers.filter((layer) => layer.systemId === activeSystemId);
  }, [layers, activeSystemId, combinedMode]);

  const isFemaleSkeletalMode =
    viewMode === 'female' && !isMuscularContextActive && !femaleLocalUploadSource;

  const visibleSkeletalGuidedTracks = isFemaleSkeletalMode
    ? FEMALE_GUIDED_SKELETAL_TRACKS
    : GUIDED_SKELETAL_TRACKS;

  const activeTrack = useMemo(() => {
    if (isFemaleSkeletalMode) {
      return (
        FEMALE_GUIDED_SKELETAL_TRACKS.find(
          (track) => track.id === activeFemaleTrackId,
        ) ??
        FEMALE_GUIDED_SKELETAL_TRACKS[0] ??
        null
      );
    }
    return (
      GUIDED_SKELETAL_TRACKS.find((track) => track.id === activeTrackId) ??
      GUIDED_SKELETAL_TRACKS[0] ??
      null
    );
  }, [activeFemaleTrackId, activeTrackId, isFemaleSkeletalMode]);

  const effectiveSkeletalStepIndex = isFemaleSkeletalMode
    ? activeFemaleStepIndex
    : activeStepIndex;

  const activeMuscularTrack = useMemo(
    () =>
      MUSCULAR_GUIDED_TRACKS.find(
        (track) => track.id === activeMuscularTrackId,
      ) ??
      MUSCULAR_GUIDED_TRACKS[0] ??
      null,
    [activeMuscularTrackId],
  );

  const dispatchCameraAction = useCallback(
    (type: CameraActionType, targetMeshName?: string | null) => {
      if (type === 'reset') {
        setCameraPreset('anterior');
        setAutoRotate(false);
      }
      setCameraCommand((previous) => ({
        type,
        targetMeshName: targetMeshName ?? null,
        sequence: (previous?.sequence ?? 0) + 1,
      }));
    },
    [],
  );

  const selectCameraPreset = useCallback((preset: CameraViewPreset) => {
    setCameraPreset(preset);
    setPresetVersion((value) => value + 1);
  }, []);

  const focusMeshByName = useCallback(
    (meshNodeName: string) => {
      dispatchCameraAction('focus-selected', meshNodeName);
    },
    [dispatchCameraAction],
  );

  const focusSelectedMesh = useCallback(() => {
    if (!selectedMesh) {
      return;
    }
    focusMeshByName(selectedMesh.meshNodeName);
  }, [focusMeshByName, selectedMesh]);

  const selectStructureByNodeName = useCallback(
    (glbNodeName: string, config?: { readonly focus?: boolean }) => {
      if (isMarrowIndexedNode(glbNodeName)) {
        const marrowEntry = resolveMarrowStructure(glbNodeName);
        if (
          viewMode === 'male' &&
          marrowEntry &&
          marrowEntry.representation === 'male'
        ) {
          const overlayKey: MaleMarrowOverlayKey =
            marrowEntry.marrowSystemKey === 'lymphoid'
              ? 'lymphoid'
              : marrowEntry.marrowSystemKey === 'organs'
                ? 'organs'
                : marrowEntry.marrowSystemKey === 'nervous'
                  ? 'nervous'
                  : marrowEntry.marrowSystemKey === 'ligaments'
                    ? 'ligaments'
                    : 'skin';

          setMaleMarrowOverlays((prev) =>
            prev[overlayKey].enabled
              ? prev
              : {
                  ...prev,
                  [overlayKey]: { ...prev[overlayKey], enabled: true },
                },
          );
          setHiddenMeshNames((previous) =>
            previous.filter((name) => name !== glbNodeName),
          );
          setIsolatedMeshName((previous) =>
            previous && previous !== glbNodeName ? null : previous,
          );
          setSelectedMeshState({
            meshNodeName: marrowEntry.glbNodeName,
            threeObjectName: marrowEntry.glbNodeName.replace(/\./g, ''),
            displayLabel: marrowEntry.displayNameWithSide,
            glbId: marrowEntry.canonicalId,
            glbSide: marrowEntry.sideCode,
            glbBody: 'm',
            materialName: null,
            matchedSystemId: marrowEntry.systemId,
            matchedLayerId: `overlay-${overlayKey}`,
            vertexCount: 0,
            dimensionsMeters: [0, 0, 0],
          });

          if (config?.focus !== false) {
            focusMeshByName(glbNodeName);
          }
          return;
        }

        if (
          viewMode === 'female' &&
          marrowEntry &&
          marrowEntry.representation === 'female'
        ) {
          const overlayKey: FemaleMarrowOverlayKey =
            marrowEntry.marrowSystemKey === 'female-skeletal'
              ? 'skeletalContext'
              : marrowEntry.marrowSystemKey === 'female-organs'
                ? 'organs'
                : marrowEntry.marrowSystemKey === 'female-nervous'
                  ? 'nervous'
                  : marrowEntry.marrowSystemKey === 'female-ligaments'
                    ? 'ligaments'
                    : 'skin';

          setFemaleMarrowOverlays((prev) =>
            prev[overlayKey].enabled
              ? prev
              : {
                  ...prev,
                  [overlayKey]: { ...prev[overlayKey], enabled: true },
                },
          );
          setHiddenMeshNames((previous) =>
            previous.filter((name) => name !== glbNodeName),
          );
          setIsolatedMeshName((previous) =>
            previous && previous !== glbNodeName ? null : previous,
          );
          setSelectedMeshState({
            meshNodeName: marrowEntry.glbNodeName,
            threeObjectName: marrowEntry.glbNodeName.replace(/\./g, ''),
            displayLabel: marrowEntry.displayNameWithSide,
            glbId: marrowEntry.canonicalId,
            glbSide: marrowEntry.sideCode,
            glbBody: 'f',
            materialName: null,
            matchedSystemId: marrowEntry.systemId,
            matchedLayerId: `overlay-female-${overlayKey}`,
            vertexCount: 0,
            dimensionsMeters: [0, 0, 0],
          });

          if (config?.focus !== false) {
            focusMeshByName(glbNodeName);
          }
          return;
        }
      }

      if (isDuFemaleLowerExtremityNode(glbNodeName)) {
        const duEntry = resolveDuFemaleStructure(glbNodeName);
        if (!duEntry) return;

        setHiddenMeshNames((previous) =>
          previous.filter((name) => name !== glbNodeName),
        );
        setIsolatedMeshName((previous) =>
          previous && previous !== glbNodeName ? null : previous,
        );
        setDuCategoryState((prev) =>
          prev[duEntry.tissueCategory].visible
            ? prev
            : {
                ...prev,
                [duEntry.tissueCategory]: {
                  ...prev[duEntry.tissueCategory],
                  visible: true,
                },
              },
        );
        if (
          duEntry.laterality !== 'midline' &&
          duLateralityFilter !== 'all' &&
          duLateralityFilter !== duEntry.laterality
        ) {
          setDuLateralityFilter('all');
        }
        if (
          duEntry.tissueCategory === 'muscle' &&
          duDepthFilter !== 'all' &&
          duEntry.layerDepth !== duDepthFilter
        ) {
          setDuDepthFilter('all');
        }

        setSelectedMeshState({
          meshNodeName: duEntry.glbNodeName,
          threeObjectName: duEntry.glbNodeName,
          displayLabel: duEntry.displayNameWithSide,
          glbId: duEntry.canonicalId,
          glbSide: duEntry.sideCode,
          glbBody: 'f',
          materialName: null,
          matchedSystemId: 'muscular',
          matchedLayerId: `du-${duEntry.tissueCategory}`,
          vertexCount: 0,
          dimensionsMeters: [0, 0, 0],
        });

        if (duEntry.tissueCategory === 'muscle') {
          recordInspectedMuscle(duEntry.glbNodeName);
        }

        if (config?.focus !== false) {
          focusMeshByName(glbNodeName);
        }
        return;
      }

      const isMuscle = isRegisteredMuscularMesh(glbNodeName);

      if (isMuscle) {
        // Never silently select male muscular meshes on a pending female muscular stage.
        if (
          viewMode === 'female' &&
          !femaleLocalUploadSource?.url &&
          !muscularAssetConfig?.assetPath
        ) {
          return;
        }
        const muscularEntry = MUSCULAR_MESH_BY_NODE[glbNodeName];
        setActiveSystemId((current) =>
          current === 'muscular' || current === 'all' ? current : 'muscular',
        );
        if (
          !shouldRenderMuscular &&
          muscularAssetConfig?.assetPath &&
          muscularMeshCount === 0
        ) {
          setIsMuscularLoading(true);
        }
        setLayers((previous) =>
          previous.map((layer) =>
            layer.systemId === 'muscular' ? { ...layer, visible: true } : layer,
          ),
        );
        if (muscularEntry) {
          setHiddenMuscleGroups((previous) =>
            previous.filter((g) => g !== muscularEntry.muscleGroup),
          );
        }
        setHiddenMeshNames((previous) =>
          previous.filter((name) => name !== glbNodeName),
        );
        setIsolatedMeshName((previous) =>
          previous && previous !== glbNodeName ? null : previous,
        );

        const resolvedMuscle = resolveMuscularStructure(glbNodeName, 'en');
        const sideCode =
          resolvedMuscle?.laterality === 'left'
            ? 'l'
            : resolvedMuscle?.laterality === 'right'
              ? 'r'
              : 'm';

        setSelectedMeshState({
          meshNodeName: glbNodeName,
          threeObjectName: glbNodeName,
          displayLabel: resolvedMuscle?.officialNameWithSide ?? glbNodeName,
          glbId: resolvedMuscle?.regionKey ?? glbNodeName,
          glbSide: sideCode,
          materialName: 'Atlas muscle',
          matchedSystemId: 'muscular',
          matchedLayerId:
            resolvedMuscle?.layerDepth === 'deep'
              ? 'layer-muscular-deep'
              : resolvedMuscle?.layerDepth === 'tendon'
                ? 'layer-muscular-tendons'
                : 'layer-muscular-superficial',
          vertexCount: 0,
          dimensionsMeters: [0, 0, 0],
        });

        recordInspectedMuscle(glbNodeName);
      } else {
        setActiveSystemId((current) =>
          current === 'all' || current === 'skeletal' ? current : 'skeletal',
        );
        if (!shouldRenderSkeletal) {
          setIsSkeletalLoading(true);
        }
        setLayers((previous) =>
          previous.map((layer) =>
            layer.systemId === 'skeletal' ? { ...layer, visible: true } : layer,
          ),
        );
        setHiddenMeshNames((previous) =>
          previous.filter((name) => name !== glbNodeName),
        );
        setIsolatedMeshName((previous) =>
          previous && previous !== glbNodeName ? null : previous,
        );

        const resolvedBone = resolveSkeletalStructure(glbNodeName, 'en');
        const sideCode =
          resolvedBone.laterality === 'left'
            ? 'l'
            : resolvedBone.laterality === 'right'
              ? 'r'
              : 'm';

        setSelectedMeshState({
          meshNodeName: resolvedBone.glbNodeName,
          threeObjectName: resolvedBone.glbNodeName.replace(/\./g, ''),
          displayLabel: resolvedBone.displayName,
          glbId: resolvedBone.glbId,
          glbSide: sideCode,
          materialName: 'default',
          matchedSystemId: 'skeletal',
          matchedLayerId: 'layer-skeletal-complete',
          vertexCount: 0,
          dimensionsMeters: [0, 0, 0],
        });

        recordInspectedNode(glbNodeName);
      }

      if (config?.focus !== false) {
        focusMeshByName(glbNodeName);
      }
    },
    [
      duDepthFilter,
      duLateralityFilter,
      femaleLocalUploadSource?.url,
      focusMeshByName,
      muscularAssetConfig?.assetPath,
      muscularMeshCount,
      recordInspectedMuscle,
      recordInspectedNode,
      shouldRenderMuscular,
      shouldRenderSkeletal,
      viewMode,
    ],
  );

  /**
   * Cross-system bone navigation from Muscular InfoPanel:
   * Switches cleanly to Skeletal (or keeps Combined view with reduced muscle opacity)
   * and focuses the related bone.
   */
  const navigateToRelatedBone = useCallback(
    (skeletalGlbNodeName: string) => {
      setActiveSystemId('skeletal');
      setCombinedMode(false);
      setLearningModeState('explore');
      setIsolatedMeshName(null);
      setLayers((previous) =>
        previous.map((layer) => ({
          ...layer,
          visible: layer.systemId === 'skeletal',
        })),
      );
      if (skeletalMeshCount === 0) {
        setIsSkeletalLoading(true);
      }
      selectStructureByNodeName(skeletalGlbNodeName, { focus: true });
    },
    [selectStructureByNodeName, skeletalMeshCount],
  );

  const startNextQuizQuestion = useCallback(
    (
      excludeNodeName?: string | null,
      overrideSystem?: 'skeletal' | 'muscular',
      overrideDifficulty?: QuizDifficulty,
    ) => {
      const targetSystem =
        overrideSystem ??
        (activeSystemId === 'muscular' ? 'muscular' : 'skeletal');
      const targetDifficulty = overrideDifficulty ?? quizDifficulty;

      if (targetSystem === 'muscular') {
        const candidates = getVerifiedMuscularQuizCandidates(
          targetDifficulty,
          'en',
        );
        if (candidates.length === 0) {
          return;
        }
        const pool = excludeNodeName
          ? candidates.filter((item) => item.glbMeshName !== excludeNodeName)
          : candidates;
        const choices = pool.length > 0 ? pool : candidates;
        const chosen = choices[Math.floor(Math.random() * choices.length)];
        if (!chosen) {
          return;
        }

        setIsolatedMeshName(null);
        setHiddenMeshNames([]);
        setHiddenMuscleGroups([]);
        setSelectedMeshState(null);
        setQuizRound({
          system: 'muscular',
          targetNodeName: chosen.glbMeshName,
          targetLabel: chosen.officialNameWithSide,
          difficulty: targetDifficulty,
          explanation: chosen.record?.quizExplanation.en,
          status: 'awaiting-answer',
          lastAttemptedNodeName: null,
        });
        return;
      }

      const activeSkeletalCandidates =
        viewMode === 'female' && !femaleLocalUploadSource
          ? femaleSkeletalQuizCandidates
          : skeletalQuizCandidates;

      if (activeSkeletalCandidates.length === 0) {
        return;
      }
      const pool = excludeNodeName
        ? activeSkeletalCandidates.filter(
            (item) => item.glbNodeName !== excludeNodeName,
          )
        : activeSkeletalCandidates;
      const choices = pool.length > 0 ? pool : activeSkeletalCandidates;
      const chosen = choices[Math.floor(Math.random() * choices.length)];
      if (!chosen) {
        return;
      }

      setIsolatedMeshName(null);
      setHiddenMeshNames([]);
      setSelectedMeshState(null);
      setQuizRound({
        system: 'skeletal',
        targetNodeName: chosen.glbNodeName,
        targetLabel: chosen.officialNameWithSide,
        status: 'awaiting-answer',
        lastAttemptedNodeName: null,
      });
    },
    [
      activeSystemId,
      femaleLocalUploadSource,
      femaleSkeletalQuizCandidates,
      quizDifficulty,
      skeletalQuizCandidates,
      viewMode,
    ],
  );

  const handleSelectMeshFromCanvas = useCallback(
    (telemetry: SelectedMeshTelemetry) => {
      const isMuscle = isRegisteredMuscularMesh(telemetry.meshNodeName);

      if (learningMode === 'quiz' && quizRound) {
        const isCorrect = telemetry.meshNodeName === quizRound.targetNodeName;
        if (quizRound.system === 'muscular') {
          recordMuscularQuizAttempt(
            quizRound.difficulty ?? quizDifficulty,
            isCorrect,
          );
          if (isCorrect) {
            recordInspectedMuscle(telemetry.meshNodeName);
          }
        } else {
          recordQuizAttempt(isCorrect);
          if (isCorrect) {
            recordInspectedNode(telemetry.meshNodeName);
          }
        }
        setSelectedMeshState(telemetry);
        setQuizRound({
          ...quizRound,
          status: isCorrect ? 'correct' : 'incorrect',
          lastAttemptedNodeName: telemetry.meshNodeName,
        });
        return;
      }

      setSelectedMeshState(telemetry);
      if (isMarrowIndexedNode(telemetry.meshNodeName)) {
        return;
      }
      if (isMuscle || isDuFemaleMuscleNode(telemetry.meshNodeName)) {
        recordInspectedMuscle(telemetry.meshNodeName);
      } else if (!isDuFemaleLowerExtremityNode(telemetry.meshNodeName)) {
        recordInspectedNode(telemetry.meshNodeName);
      }
    },
    [
      learningMode,
      quizDifficulty,
      quizRound,
      recordInspectedMuscle,
      recordInspectedNode,
      recordMuscularQuizAttempt,
      recordQuizAttempt,
    ],
  );

  const revealQuizAnswer = useCallback(() => {
    if (!quizRound) {
      return;
    }
    selectStructureByNodeName(quizRound.targetNodeName, { focus: true });
  }, [quizRound, selectStructureByNodeName]);

  const setLearningMode = useCallback(
    (mode: AnatomyLearningMode) => {
      // Do not launch male muscular learning tools on a pending, regional DU, or Female Marrow multi-system stage.
      if (
        (isFemaleMuscularPending ||
          isFemaleDuMuscularActive ||
          hasActiveFemaleMarrowOverlays) &&
        mode !== 'explore'
      ) {
        setLearningModeState('explore');
        return;
      }

      setLearningModeState(mode);
      if (mode === 'actions') {
        if (viewMode === 'female') {
          setLearningModeState('explore');
          return;
        }
        if (activeSystemId !== 'muscular' && activeSystemId !== 'all') {
          setActiveSystemId('muscular');
          setLayers((previous) =>
            previous.map((layer) => ({
              ...layer,
              visible: layer.systemId === 'muscular',
            })),
          );
          if (muscularMeshCount === 0 && muscularAssetConfig?.assetPath) {
            setIsMuscularLoading(true);
          }
        }
        return;
      }

      if (mode === 'quiz') {
        const quizSystem =
          activeSystemId === 'muscular' || activeSystemId === 'all'
            ? 'muscular'
            : 'skeletal';
        setActiveSystemId(quizSystem);
        setCombinedMode(false);
        setLayers((previous) =>
          previous.map((layer) => ({
            ...layer,
            visible: layer.systemId === quizSystem,
          })),
        );
        setCameraPreset('anterior');
        setPresetVersion((v) => v + 1);
        startNextQuizQuestion(null, quizSystem, quizDifficulty);
      } else if (mode === 'guided') {
        if (activeSystemId === 'muscular' || activeSystemId === 'all') {
          const step =
            activeMuscularTrack?.steps[activeMuscularStepIndex] ??
            activeMuscularTrack?.steps[0];
          if (step) {
            selectStructureByNodeName(step.glbMeshName, { focus: true });
          }
        } else {
          const step =
            activeTrack?.steps[effectiveSkeletalStepIndex] ??
            activeTrack?.steps[0];
          if (step) {
            selectStructureByNodeName(step.glbNodeName, { focus: true });
          }
        }
      }
    },
    [
      activeMuscularStepIndex,
      activeMuscularTrack,
      activeSystemId,
      activeTrack,
      effectiveSkeletalStepIndex,
      hasActiveFemaleMarrowOverlays,
      isFemaleDuMuscularActive,
      isFemaleMuscularPending,
      muscularAssetConfig?.assetPath,
      muscularMeshCount,
      quizDifficulty,
      selectStructureByNodeName,
      startNextQuizQuestion,
      viewMode,
    ],
  );

  const changeQuizDifficulty = useCallback(
    (difficulty: QuizDifficulty) => {
      setQuizDifficulty(difficulty);
      if (learningMode === 'quiz' && activeSystemId === 'muscular') {
        startNextQuizQuestion(null, 'muscular', difficulty);
      }
    },
    [activeSystemId, learningMode, startNextQuizQuestion],
  );

  const selectGuidedTrack = useCallback(
    (trackId: string) => {
      const pool = isFemaleSkeletalMode
        ? FEMALE_GUIDED_SKELETAL_TRACKS
        : GUIDED_SKELETAL_TRACKS;
      if (isFemaleSkeletalMode) {
        setActiveFemaleTrackId(trackId);
        setActiveFemaleStepIndex(0);
      } else {
        setActiveTrackId(trackId);
        setActiveStepIndex(0);
      }
      const track = pool.find((item) => item.id === trackId);
      const firstStep = track?.steps[0];
      if (firstStep) {
        selectStructureByNodeName(firstStep.glbNodeName, { focus: true });
      }
    },
    [isFemaleSkeletalMode, selectStructureByNodeName],
  );

  const goToGuidedStep = useCallback(
    (stepIndex: number) => {
      if (!activeTrack) {
        return;
      }
      const clamped = Math.max(
        0,
        Math.min(activeTrack.steps.length - 1, stepIndex),
      );
      if (isFemaleSkeletalMode) {
        setActiveFemaleStepIndex(clamped);
      } else {
        setActiveStepIndex(clamped);
      }
      const step = activeTrack.steps[clamped];
      if (step) {
        selectStructureByNodeName(step.glbNodeName, { focus: true });
      }
      if (clamped === activeTrack.steps.length - 1) {
        recordGuidedTrackCompleted(activeTrack.id);
      }
    },
    [
      activeTrack,
      isFemaleSkeletalMode,
      recordGuidedTrackCompleted,
      selectStructureByNodeName,
    ],
  );

  const selectMuscularGuidedTrack = useCallback(
    (trackId: string) => {
      setActiveMuscularTrackId(trackId);
      setActiveMuscularStepIndex(0);
      const track = MUSCULAR_GUIDED_TRACKS.find((item) => item.id === trackId);
      const firstStep = track?.steps[0];
      if (firstStep) {
        selectStructureByNodeName(firstStep.glbMeshName, { focus: true });
      }
    },
    [selectStructureByNodeName],
  );

  const goToMuscularGuidedStep = useCallback(
    (stepIndex: number) => {
      if (!activeMuscularTrack) {
        return;
      }
      const clamped = Math.max(
        0,
        Math.min(activeMuscularTrack.steps.length - 1, stepIndex),
      );
      setActiveMuscularStepIndex(clamped);
      const step = activeMuscularTrack.steps[clamped];
      if (step) {
        selectStructureByNodeName(step.glbMeshName, { focus: true });
      }
      if (clamped === activeMuscularTrack.steps.length - 1) {
        recordMuscularTrackCompleted(activeMuscularTrack.id);
      }
    },
    [
      activeMuscularTrack,
      recordMuscularTrackCompleted,
      selectStructureByNodeName,
    ],
  );

  const toggleCombinedMode = useCallback(() => {
    // Combined overlay requires both assets to be available AND coordinate-frame compatible.
    if (
      !skeletalAssetConfig?.assetPath ||
      !muscularAssetConfig?.assetPath ||
      !canOverlayCoordinateFrames(
        resolveAssetCoordinateFrame(skeletalAssetConfig),
        resolveAssetCoordinateFrame(muscularAssetConfig),
      )
    ) {
      return;
    }
    setCombinedMode((current) => {
      const next = !current;
      if (next) {
        if (skeletalMeshCount === 0) setIsSkeletalLoading(true);
        if (muscularMeshCount === 0) setIsMuscularLoading(true);
        setActiveSystemId('muscular');
        setLayers((previous) =>
          previous.map((layer) => ({
            ...layer,
            visible:
              layer.systemId === 'skeletal' || layer.systemId === 'muscular',
            opacity: layer.systemId === 'muscular' ? 0.78 : 1,
          })),
        );
      } else {
        setLayers((previous) =>
          previous.map((layer) => ({
            ...layer,
            visible: layer.systemId === activeSystemId,
            opacity: 1,
          })),
        );
      }
      return next;
    });
  }, [
    activeSystemId,
    muscularAssetConfig?.assetPath,
    muscularMeshCount,
    skeletalAssetConfig?.assetPath,
    skeletalMeshCount,
  ]);

  const toggleMuscleGroupVisibility = useCallback((groupId: MuscleGroupId) => {
    setHiddenMuscleGroups((previous) =>
      previous.includes(groupId)
        ? previous.filter((g) => g !== groupId)
        : [...previous, groupId],
    );
  }, []);

  const toggleIsolateSelected = useCallback(() => {
    if (!selectedMesh) {
      return;
    }
    setIsolatedMeshName((current) => {
      const next =
        current === selectedMesh.meshNodeName
          ? null
          : selectedMesh.meshNodeName;
      if (next) {
        focusMeshByName(next);
      }
      return next;
    });
  }, [focusMeshByName, selectedMesh]);

  const toggleHideSelected = useCallback(() => {
    if (!selectedMesh) {
      return;
    }
    const target = selectedMesh.meshNodeName;
    setHiddenMeshNames((previous) =>
      previous.includes(target)
        ? previous.filter((item) => item !== target)
        : [...previous, target],
    );
    setIsolatedMeshName((current) => (current === target ? null : current));
  }, [selectedMesh]);

  const showMeshByName = useCallback((glbNodeName: string) => {
    setHiddenMeshNames((previous) =>
      previous.filter((item) => item !== glbNodeName),
    );
  }, []);

  const toggleDuCategoryVisibility = useCallback(
    (category: DuFemaleTissueCategory) => {
      setDuCategoryState((prev) => ({
        ...prev,
        [category]: {
          ...prev[category],
          visible: !prev[category].visible,
        },
      }));
    },
    [],
  );

  const setDuCategoryOpacity = useCallback(
    (category: DuFemaleTissueCategory, opacity: number) => {
      const clamped = Math.min(1, Math.max(0.1, opacity));
      setDuCategoryState((prev) => ({
        ...prev,
        [category]: {
          ...prev[category],
          opacity: clamped,
        },
      }));
    },
    [],
  );

  const applyDuViewPreset = useCallback(
    (preset: 'combined' | 'muscles-only' | 'skeleton-only') => {
      if (preset === 'muscles-only') {
        setDuCategoryState({
          muscle: { visible: true, opacity: 1 },
          bone: { visible: false, opacity: 1 },
          cartilage: { visible: false, opacity: 1 },
          ligament: { visible: false, opacity: 1 },
        });
      } else if (preset === 'skeleton-only') {
        setDuCategoryState({
          muscle: { visible: false, opacity: 1 },
          bone: { visible: true, opacity: 1 },
          cartilage: { visible: true, opacity: 1 },
          ligament: { visible: true, opacity: 1 },
        });
      } else {
        setDuCategoryState({
          muscle: { visible: true, opacity: 1 },
          bone: { visible: true, opacity: 1 },
          cartilage: { visible: true, opacity: 1 },
          ligament: { visible: true, opacity: 1 },
        });
      }
    },
    [],
  );

  const toggleMaleMarrowOverlay = useCallback(
    (key: MaleMarrowOverlayKey) => {
      if (viewMode !== 'male' || localUploadSource) {
        return;
      }
      setMaleMarrowOverlays((prev) => {
        const nextEnabled = !prev[key].enabled;
        if (nextEnabled) {
          setLoadingExtraSystemIds((ids) =>
            ids.includes(key) ? ids : [...ids, key],
          );
          setLayers((prevLayers) =>
            prevLayers.map((layer) =>
              layer.systemId === 'skeletal'
                ? { ...layer, visible: true }
                : layer,
            ),
          );
        } else {
          releaseAnatomyAsset(MALE_MARROW_OVERLAY_URLS[key]);
          setLoadingExtraSystemIds((ids) => ids.filter((id) => id !== key));
          setExtraSystemMeshCounts((counts) => {
            const next = { ...counts };
            delete next[key];
            return next;
          });
          setSelectedMeshState((curr) =>
            curr && curr.matchedLayerId === `overlay-${key}` ? null : curr,
          );
        }
        return {
          ...prev,
          [key]: { ...prev[key], enabled: nextEnabled },
        };
      });
    },
    [localUploadSource, viewMode],
  );

  const setMaleMarrowOverlayOpacity = useCallback(
    (key: MaleMarrowOverlayKey, opacity: number) => {
      const clamped = Math.min(1, Math.max(0.1, opacity));
      setMaleMarrowOverlays((prev) => ({
        ...prev,
        [key]: { ...prev[key], opacity: clamped },
      }));
    },
    [],
  );

  const applyMaleMarrowPreset = useCallback(
    (preset: 'skeleton-only' | 'visceral-nerves' | 'full-with-skin') => {
      if (viewMode !== 'male' || localUploadSource) {
        return;
      }
      setIsolatedMeshName(null);
      setHiddenMeshNames([]);
      setLayers((prevLayers) =>
        prevLayers.map((layer) =>
          layer.systemId === 'skeletal'
            ? { ...layer, visible: true, opacity: 1 }
            : layer,
        ),
      );

      if (preset === 'skeleton-only') {
        for (const url of Object.values(MALE_MARROW_OVERLAY_URLS)) {
          releaseAnatomyAsset(url);
        }
        setMaleMarrowOverlays(DEFAULT_MALE_MARROW_OVERLAY_STATE);
        setLoadingExtraSystemIds([]);
        setExtraSystemMeshCounts({});
        setSelectedMeshState((curr) =>
          curr && isMarrowIndexedNode(curr.meshNodeName) ? null : curr,
        );
        return;
      }

      const nextKeys: MaleMarrowOverlayKey[] =
        preset === 'visceral-nerves'
          ? ['organs', 'lymphoid', 'nervous']
          : ['organs', 'lymphoid', 'nervous', 'ligaments', 'skin'];

      setMaleMarrowOverlays((prev) => {
        const next: Record<MaleMarrowOverlayKey, MaleMarrowOverlaySetting> = {
          organs: {
            enabled: nextKeys.includes('organs'),
            opacity: prev.organs.opacity,
          },
          lymphoid: {
            enabled: nextKeys.includes('lymphoid'),
            opacity: prev.lymphoid.opacity,
          },
          nervous: {
            enabled: nextKeys.includes('nervous'),
            opacity: prev.nervous.opacity,
          },
          ligaments: {
            enabled: nextKeys.includes('ligaments'),
            opacity: prev.ligaments.opacity,
          },
          skin: {
            enabled: nextKeys.includes('skin'),
            opacity: prev.skin.opacity,
          },
        };
        const newlyLoading = nextKeys.filter((k) => !prev[k].enabled);
        if (newlyLoading.length > 0) {
          setLoadingExtraSystemIds((ids) =>
            Array.from(new Set([...ids, ...newlyLoading])),
          );
        }
        return next;
      });
    },
    [localUploadSource, viewMode],
  );

  const toggleFemaleMarrowOverlay = useCallback(
    (key: FemaleMarrowOverlayKey) => {
      if (viewMode !== 'female' || femaleLocalUploadSource) {
        return;
      }
      setLearningModeState('explore');
      setFemaleMarrowOverlays((prev) => {
        const nextEnabled = !prev[key].enabled;
        const mountId = `female-${key}`;
        if (nextEnabled) {
          setLoadingExtraSystemIds((ids) =>
            ids.includes(mountId) ? ids : [...ids, mountId],
          );
          // Clear any HRA/DU selection when transitioning into marrow-female-standing-v1
          setSelectedMeshState((curr) =>
            curr && !isMarrowIndexedNode(curr.meshNodeName) ? null : curr,
          );
          setIsolatedMeshName(null);
          setHiddenMeshNames([]);
        } else {
          releaseAnatomyAsset(FEMALE_MARROW_OVERLAY_URLS[key]);
          setLoadingExtraSystemIds((ids) => ids.filter((id) => id !== mountId));
          setExtraSystemMeshCounts((counts) => {
            const next = { ...counts };
            delete next[mountId];
            return next;
          });
          setSelectedMeshState((curr) =>
            curr && curr.matchedLayerId === `overlay-${mountId}` ? null : curr,
          );
        }
        return {
          ...prev,
          [key]: { ...prev[key], enabled: nextEnabled },
        };
      });
    },
    [femaleLocalUploadSource, viewMode],
  );

  const setFemaleMarrowOverlayOpacity = useCallback(
    (key: FemaleMarrowOverlayKey, opacity: number) => {
      const clamped = Math.min(1, Math.max(0.1, opacity));
      setFemaleMarrowOverlays((prev) => ({
        ...prev,
        [key]: { ...prev[key], opacity: clamped },
      }));
    },
    [],
  );

  const applyFemaleMarrowPreset = useCallback(
    (preset: 'specialist' | 'context-organs' | 'full-with-skin') => {
      if (viewMode !== 'female' || femaleLocalUploadSource) {
        return;
      }
      setLearningModeState('explore');
      setIsolatedMeshName(null);
      setHiddenMeshNames([]);

      if (preset === 'specialist') {
        for (const url of Object.values(FEMALE_MARROW_OVERLAY_URLS)) {
          releaseAnatomyAsset(url);
        }
        setFemaleMarrowOverlays(DEFAULT_FEMALE_MARROW_OVERLAY_STATE);
        setLoadingExtraSystemIds([]);
        setExtraSystemMeshCounts({});
        setSelectedMeshState((curr) =>
          curr && isMarrowIndexedNode(curr.meshNodeName) ? null : curr,
        );
        return;
      }

      const nextKeys: FemaleMarrowOverlayKey[] =
        preset === 'context-organs'
          ? ['skeletalContext', 'organs', 'nervous']
          : ['skeletalContext', 'organs', 'nervous', 'ligaments', 'skin'];

      setSelectedMeshState((curr) =>
        curr && !isMarrowIndexedNode(curr.meshNodeName) ? null : curr,
      );

      setFemaleMarrowOverlays((prev) => {
        const next: Record<FemaleMarrowOverlayKey, MaleMarrowOverlaySetting> = {
          skeletalContext: {
            enabled: nextKeys.includes('skeletalContext'),
            opacity: prev.skeletalContext.opacity,
          },
          organs: {
            enabled: nextKeys.includes('organs'),
            opacity: prev.organs.opacity,
          },
          nervous: {
            enabled: nextKeys.includes('nervous'),
            opacity: prev.nervous.opacity,
          },
          ligaments: {
            enabled: nextKeys.includes('ligaments'),
            opacity: prev.ligaments.opacity,
          },
          skin: {
            enabled: nextKeys.includes('skin'),
            opacity: prev.skin.opacity,
          },
        };
        for (const k of Object.keys(
          FEMALE_MARROW_OVERLAY_URLS,
        ) as FemaleMarrowOverlayKey[]) {
          if (prev[k].enabled && !next[k].enabled) {
            releaseAnatomyAsset(FEMALE_MARROW_OVERLAY_URLS[k]);
          }
        }
        const newlyLoading = nextKeys
          .filter((k) => !prev[k].enabled)
          .map((k) => `female-${k}`);
        if (newlyLoading.length > 0) {
          setLoadingExtraSystemIds((ids) =>
            Array.from(new Set([...ids, ...newlyLoading])),
          );
        }
        return next;
      });
    },
    [femaleLocalUploadSource, viewMode],
  );

  const handleExtraSystemLoaded = useCallback(
    (assetId: string, meshCount: number) => {
      setExtraSystemMeshCounts((prev) => ({ ...prev, [assetId]: meshCount }));
      setLoadingExtraSystemIds((ids) => ids.filter((id) => id !== assetId));
    },
    [],
  );

  const restoreAllMeshes = useCallback(() => {
    setIsolatedMeshName(null);
    setHiddenMeshNames([]);
    setHiddenMuscleGroups([]);
    setDuLateralityFilter('all');
    setDuDepthFilter('all');
    setDuCategoryState({
      muscle: { visible: true, opacity: 1 },
      bone: { visible: true, opacity: 1 },
      cartilage: { visible: true, opacity: 1 },
      ligament: { visible: true, opacity: 1 },
    });
    setMaleMarrowOverlays((prev) => ({
      organs: { ...prev.organs, opacity: 1 },
      lymphoid: { ...prev.lymphoid, opacity: 1 },
      nervous: { ...prev.nervous, opacity: 1 },
      ligaments: { ...prev.ligaments, opacity: 1 },
      skin: { ...prev.skin, opacity: 0.22 },
    }));
    setFemaleMarrowOverlays((prev) => ({
      skeletalContext: { ...prev.skeletalContext, opacity: 1 },
      organs: { ...prev.organs, opacity: 1 },
      nervous: { ...prev.nervous, opacity: 1 },
      ligaments: { ...prev.ligaments, opacity: 1 },
      skin: { ...prev.skin, opacity: 0.22 },
    }));
    setLayers((previous) =>
      previous.map((layer) => ({
        ...layer,
        visible:
          activeSystemId === 'all' || combinedMode
            ? layer.systemId === 'skeletal' || layer.systemId === 'muscular'
            : layer.systemId === activeSystemId,
        opacity: 1,
      })),
    );
  }, [activeSystemId, combinedMode]);

  const toggleLayerVisibility = useCallback((layerId: string) => {
    setLayers((previous) =>
      previous.map((layer) =>
        layer.id === layerId ? { ...layer, visible: !layer.visible } : layer,
      ),
    );
  }, []);

  const setLayerOpacity = useCallback((layerId: string, opacity: number) => {
    const clamped = Math.min(1, Math.max(0.1, opacity));
    setLayers((previous) =>
      previous.map((layer) =>
        layer.id === layerId ? { ...layer, opacity: clamped } : layer,
      ),
    );
  }, []);

  const selectSystem = useCallback(
    (systemId: AnatomicalSystemId | 'all') => {
      setActiveSystemId(systemId);
      setCombinedMode(systemId === 'all');
      setSelectedMeshState(null);
      setIsolatedMeshName(null);
      setHiddenMeshNames([]);
      setHiddenMuscleGroups([]);

      // Switching to Skeletal or Muscular in Female mode cleanly returns from Female Marrow overlays to CC BY 4.0 HRA / DU specialist assets.
      if (
        viewMode === 'female' &&
        (systemId === 'skeletal' || systemId === 'muscular')
      ) {
        for (const url of Object.values(FEMALE_MARROW_OVERLAY_URLS)) {
          releaseAnatomyAsset(url);
        }
        setFemaleMarrowOverlays(DEFAULT_FEMALE_MARROW_OVERLAY_STATE);
        setLoadingExtraSystemIds([]);
        setExtraSystemMeshCounts({});
      }

      if (
        (systemId === 'skeletal' || systemId === 'all') &&
        skeletalMeshCount === 0 &&
        Boolean(skeletalAssetConfig?.assetPath)
      ) {
        setIsSkeletalLoading(true);
      } else if (systemId !== 'skeletal' && systemId !== 'all') {
        setIsSkeletalLoading(false);
      }
      if (
        (systemId === 'muscular' || systemId === 'all') &&
        muscularMeshCount === 0 &&
        Boolean(muscularAssetConfig?.assetPath)
      ) {
        setIsMuscularLoading(true);
      } else if (!muscularAssetConfig?.assetPath) {
        setIsMuscularLoading(false);
      }

      if (systemId !== 'muscular' && learningMode === 'actions') {
        setLearningModeState('explore');
      }
      if (
        viewMode === 'female' &&
        systemId === 'muscular' &&
        !femaleLocalUploadSource?.url
      ) {
        setLearningModeState('explore');
      } else if (
        learningMode === 'quiz' &&
        (systemId === 'skeletal' || systemId === 'muscular')
      ) {
        startNextQuizQuestion(null, systemId, quizDifficulty);
      }

      setLayers((previous) =>
        previous.map((layer) => ({
          ...layer,
          visible:
            systemId === 'all'
              ? layer.systemId === 'skeletal' || layer.systemId === 'muscular'
              : layer.systemId === systemId,
          opacity: systemId === 'all' && layer.systemId === 'muscular' ? 0.78 : 1,
        })),
      );
    },
    [
      femaleLocalUploadSource?.url,
      learningMode,
      muscularAssetConfig?.assetPath,
      muscularMeshCount,
      quizDifficulty,
      skeletalAssetConfig?.assetPath,
      skeletalMeshCount,
      startNextQuizQuestion,
      viewMode,
    ],
  );

  const handleSkeletalLoaded = useCallback((meshCount: number) => {
    setSkeletalMeshCount(meshCount);
    setIsSkeletalLoading(false);
  }, []);

  const handleMuscularLoaded = useCallback((meshCount: number) => {
    setMuscularMeshCount(meshCount);
    setIsMuscularLoading(false);
  }, []);

  const handleModelLoadError = useCallback((error: Error) => {
    setIsSkeletalLoading(false);
    setIsMuscularLoading(false);
    setUploadError(
      `Failed to load 3D model: ${error.message || 'Invalid or corrupted GLB/glTF structure.'}`,
    );
  }, []);

  const loadLocalModelFile = useCallback((file: File) => {
    void validateLocalModelFile(file).then((result) => {
      if (!result.valid) {
        setUploadError(
          result.error ??
            'Unsupported file format. Please select a verified .glb or .gltf 3D model.',
        );
        return;
      }

      setUploadError(null);
      setSelectedMeshState(null);
      setIsolatedMeshName(null);
      setHiddenMeshNames([]);
      setIsSkeletalLoading(true);
      setSkeletalMeshCount(0);

      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
      }

      const blobUrl = URL.createObjectURL(file);
      objectUrlRef.current = blobUrl;

      setLocalUploadSource({
        mode: 'local-upload',
        url: blobUrl,
        fileName: file.name,
      });
    });
  }, []);

  const clearLocalModel = useCallback(() => {
    if (objectUrlRef.current) {
      useGLTF.clear(objectUrlRef.current);
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
    setSelectedMeshState(null);
    setIsolatedMeshName(null);
    setHiddenMeshNames([]);
    setUploadError(null);
    setLocalUploadSource(null);
  }, []);

  const setViewMode = useCallback(
    (mode: AnatomyViewMode) => {
      setViewModeState(mode);
      setSelectedMeshState(null);
      setIsolatedMeshName(null);
      setHiddenMeshNames([]);
      setUploadError(null);

      if (mode !== 'male') {
        // Unload & evict Male Marrow overlays cleanly when leaving Male mode.
        for (const url of Object.values(MALE_MARROW_OVERLAY_URLS)) {
          releaseAnatomyAsset(url);
        }
        setMaleMarrowOverlays(DEFAULT_MALE_MARROW_OVERLAY_STATE);
        setLoadingExtraSystemIds([]);
        setExtraSystemMeshCounts({});
      }
      if (mode !== 'female') {
        // Unload & evict Female Marrow overlays cleanly when leaving Female mode.
        for (const url of Object.values(FEMALE_MARROW_OVERLAY_URLS)) {
          releaseAnatomyAsset(url);
        }
        setFemaleMarrowOverlays(DEFAULT_FEMALE_MARROW_OVERLAY_STATE);
        setLoadingExtraSystemIds([]);
        setExtraSystemMeshCounts({});
      }

      if (mode === 'female') {
        const nextFemaleSkeletal = getAssetConfig('skeletal', 'female');
        const nextFemaleMuscular = getAssetConfig('muscular', 'female');
        setCombinedMode(false);
        setSkeletalMeshCount(0);
        setMuscularMeshCount(0);
        setIsSkeletalLoading(
          Boolean(
            femaleLocalUploadSource?.url ||
              (nextFemaleSkeletal?.assetPath &&
                (activeSystemId === 'skeletal' || activeSystemId === 'all')),
          ),
        );
        setIsMuscularLoading(
          Boolean(
            nextFemaleMuscular?.assetPath &&
              (activeSystemId === 'muscular' || activeSystemId === 'all'),
          ),
        );
        if (activeSystemId === 'muscular' && !femaleLocalUploadSource?.url) {
          setLearningModeState('explore');
        }
      } else if (mode === 'male') {
        setSkeletalMeshCount(0);
        setMuscularMeshCount(0);
        setIsSkeletalLoading(
          activeSystemId === 'skeletal' ||
            activeSystemId === 'all' ||
            (activeSystemId === 'muscular' && combinedMode),
        );
        setIsMuscularLoading(
          activeSystemId === 'muscular' || activeSystemId === 'all',
        );
      }
    },
    [activeSystemId, combinedMode, femaleLocalUploadSource?.url],
  );

  const loadFemaleLocalModelFile = useCallback((file: File) => {
    void validateLocalModelFile(file).then((result) => {
      if (!result.valid) {
        setUploadError(
          result.error ??
            'Unsupported file format. Please select a verified .glb or .gltf 3D model.',
        );
        return;
      }

      setUploadError(null);
      setFemaleSelectedMesh(null);
      setSelectedMeshState(null);
      setIsSkeletalLoading(true);
      setSkeletalMeshCount(0);

      if (femaleObjectUrlRef.current) {
        URL.revokeObjectURL(femaleObjectUrlRef.current);
      }

      const blobUrl = URL.createObjectURL(file);
      femaleObjectUrlRef.current = blobUrl;

      setFemaleLocalUploadSource({
        mode: 'local-upload',
        url: blobUrl,
        fileName: file.name,
      });
    });
  }, []);

  const clearFemaleLocalModel = useCallback(() => {
    if (femaleObjectUrlRef.current) {
      useGLTF.clear(femaleObjectUrlRef.current);
      URL.revokeObjectURL(femaleObjectUrlRef.current);
      femaleObjectUrlRef.current = null;
    }
    setFemaleSelectedMesh(null);
    setFemaleLocalUploadSource(null);
  }, []);

  const clearSelection = useCallback(() => {
    setSelectedMeshState(null);
  }, []);

  const isSelectedMeshHidden = selectedMesh
    ? hiddenMeshNames.includes(selectedMesh.meshNodeName)
    : false;
  const isSelectedMeshIsolated = selectedMesh
    ? isolatedMeshName === selectedMesh.meshNodeName
    : false;

  return {
    registeredModel,
    registeredMuscularModel,
    skeletalAssetConfig,
    muscularAssetConfig,
    maleActiveConfig,
    femaleActiveConfig,
    viewMode,
    isFemaleAssetAvailableForCurrentSystem,
    femaleLocalUploadSource,
    femaleSelectedMesh,
    systems,
    activeSystemId,
    combinedMode,
    shouldRenderSkeletal,
    shouldRenderMuscular,
    isMuscularContextActive,
    cameraPreset,
    presetVersion,
    cameraCommand,
    autoRotate,
    showReferenceGrid,
    showAnatomicalAxes,
    wireframeMode,
    layers,
    filteredLayers,
    hiddenMuscleGroups,
    selectedMesh,
    isolatedMeshName,
    hiddenMeshNames,
    isSelectedMeshHidden,
    isSelectedMeshIsolated,
    isFemaleMuscularPending,
    isFemaleDuMuscularActive,
    duCategoryState,
    duLateralityFilter,
    duDepthFilter,
    maleMarrowOverlays,
    femaleMarrowOverlays,
    activeExtraSystemMounts,
    activeMaleMarrowMounts,
    activeMaleMarrowOverlayKeys,
    activeFemaleMarrowOverlayKeys,
    hasActiveMaleMarrowOverlays,
    hasActiveFemaleMarrowOverlays,
    canUseCombinedMode: Boolean(
      skeletalAssetConfig?.assetPath &&
        muscularAssetConfig?.assetPath &&
        canOverlayCoordinateFrames(
          resolveAssetCoordinateFrame(skeletalAssetConfig),
          resolveAssetCoordinateFrame(muscularAssetConfig),
        ),
    ),
    learningMode,
    guidedTracks: visibleSkeletalGuidedTracks,
    activeTrack,
    activeStepIndex: effectiveSkeletalStepIndex,
    muscularGuidedTracks: MUSCULAR_GUIDED_TRACKS,
    activeMuscularTrack,
    activeMuscularStepIndex,
    quizDifficulty,
    quizRound,
    progress,
    muscularProgress,
    loadedMeshCount,
    isModelLoading,
    modelSource,
    localUploadSource,
    uploadError,
    selectSystem,
    setViewMode,
    setFemaleSelectedMesh,
    loadFemaleLocalModelFile,
    clearFemaleLocalModel,
    toggleCombinedMode,
    toggleMuscleGroupVisibility,
    toggleDuCategoryVisibility,
    setDuCategoryOpacity,
    applyDuViewPreset,
    setDuLateralityFilter,
    setDuDepthFilter,
    toggleMaleMarrowOverlay,
    setMaleMarrowOverlayOpacity,
    applyMaleMarrowPreset,
    toggleFemaleMarrowOverlay,
    setFemaleMarrowOverlayOpacity,
    applyFemaleMarrowPreset,
    handleExtraSystemLoaded,
    selectCameraPreset,
    dispatchCameraAction,
    focusSelectedMesh,
    focusMeshByName,
    selectStructureByNodeName,
    navigateToRelatedBone,
    toggleIsolateSelected,
    toggleHideSelected,
    showMeshByName,
    restoreAllMeshes,
    setAutoRotate,
    setShowReferenceGrid,
    setShowAnatomicalAxes,
    setWireframeMode,
    toggleLayerVisibility,
    setLayerOpacity,
    handleSelectMeshFromCanvas,
    handleSkeletalLoaded,
    handleMuscularLoaded,
    handleModelLoadError,
    clearSelection,
    setLearningMode,
    changeQuizDifficulty,
    selectGuidedTrack,
    goToGuidedStep,
    selectMuscularGuidedTrack,
    goToMuscularGuidedStep,
    startNextQuizQuestion,
    revealQuizAnswer,
    resetProgress,
    resetMuscularProgress,
    loadLocalModelFile,
    clearLocalModel,
  } as const;
}

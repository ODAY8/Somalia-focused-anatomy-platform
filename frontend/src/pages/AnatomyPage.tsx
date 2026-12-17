import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Crosshair, Info, Layers, SlidersHorizontal } from 'lucide-react';
import {
  AnatomyComparisonView,
  AnatomyControls,
  AnatomyInfoPanel,
  AnatomyNavigation,
  AnatomyToolbar,
  AnatomyViewer,
} from '@/components/anatomy';
import { VALID_ANATOMY_SYSTEM_IDS } from '@/features/anatomy/data';
import { useAnatomyLab } from '@/features/anatomy/hooks';
import type {
  AnatomicalSystemId,
  CameraFocusTarget,
  CameraViewPreset,
} from '@/features/anatomy/types';

const DEFAULT_STAGE_CAMERA: CameraFocusTarget = {
  position: [0, 0.96, 3.15],
  target: [0, 0.88, 0],
  minDistance: 0.35,
  maxDistance: 7.5,
};

const QUICK_CAMERA_PILLS: readonly {
  readonly id: CameraViewPreset;
  readonly label: string;
}[] = [
  { id: 'anterior', label: 'Ant' },
  { id: 'lateral-left', label: 'Lat' },
  { id: 'posterior', label: 'Post' },
];

export function AnatomyPage() {
  const [searchParams] = useSearchParams();
  const requestedSystem = searchParams.get('system');
  const initialSystemId: AnatomicalSystemId | 'all' =
    requestedSystem === 'all'
      ? 'all'
      : requestedSystem &&
          VALID_ANATOMY_SYSTEM_IDS.has(requestedSystem as AnatomicalSystemId)
        ? (requestedSystem as AnatomicalSystemId)
        : 'skeletal';

  const fileInputRef = useRef<HTMLInputElement>(null);
  const femaleFileInputRef = useRef<HTMLInputElement>(null);

  // Desktop contextual right panel open/collapsed state + mobile bottom sheet tab
  const [infoDrawerPinnedOpen, setInfoDrawerPinnedOpen] = useState(false);
  const [mobileSheetTab, setMobileSheetTab] = useState<'systems' | 'info'>(
    'systems',
  );

  const {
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
    activeMaleMarrowOverlayKeys,
    activeFemaleMarrowOverlayKeys,
    hasActiveMaleMarrowOverlays,
    hasActiveFemaleMarrowOverlays,
    canUseCombinedMode,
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
    loadLocalModelFile,
    clearLocalModel,
  } = useAnatomyLab({ initialSystemId });

  // Auto-switch mobile sheet to Structure Info when a mesh is selected
  useEffect(() => {
    if (selectedMesh) {
      setMobileSheetTab('info');
    }
  }, [selectedMesh]);

  const activeSystem = useMemo(
    () =>
      activeSystemId === 'all'
        ? null
        : (systems.find((system) => system.id === activeSystemId) ?? null),
    [activeSystemId, systems],
  );

  const isActiveSystemAvailable =
    Boolean(localUploadSource) ||
    Boolean(viewMode === 'female' && femaleLocalUploadSource) ||
    hasActiveMaleMarrowOverlays ||
    hasActiveFemaleMarrowOverlays ||
    activeSystemId === 'all' ||
    activeSystemId === 'skeletal' ||
    activeSystemId === 'muscular';

  const hasVisibilityOverrides =
    isolatedMeshName !== null ||
    hiddenMeshNames.length > 0 ||
    hiddenMuscleGroups.length > 0 ||
    (isFemaleDuMuscularActive &&
      (duLateralityFilter !== 'all' ||
        duDepthFilter !== 'all' ||
        !duCategoryState.muscle.visible ||
        !duCategoryState.bone.visible ||
        !duCategoryState.cartilage.visible ||
        !duCategoryState.ligament.visible));

  const handleRequestLocalUpload = useCallback(() => {
    if (viewMode === 'female') {
      femaleFileInputRef.current?.click();
      return;
    }
    fileInputRef.current?.click();
  }, [viewMode]);

  const handleRequestFemaleUpload = useCallback(() => {
    femaleFileInputRef.current?.click();
  }, []);

  const handleShowSkeletalSystem = useCallback(
    () => selectSystem('skeletal'),
    [selectSystem],
  );
  const handleSelectStructureFocused = useCallback(
    (nodeName: string) => selectStructureByNodeName(nodeName, { focus: true }),
    [selectStructureByNodeName],
  );
  const handleNextQuizQuestion = useCallback(
    () => startNextQuizQuestion(quizRound?.targetNodeName),
    [quizRound?.targetNodeName, startNextQuizQuestion],
  );
  const handleToggleAutoRotate = useCallback(
    () => setAutoRotate((value) => !value),
    [setAutoRotate],
  );
  const handleToggleGrid = useCallback(
    () => setShowReferenceGrid((value) => !value),
    [setShowReferenceGrid],
  );
  const handleToggleAxes = useCallback(
    () => setShowAnatomicalAxes((value) => !value),
    [setShowAnatomicalAxes],
  );
  const handleToggleWireframe = useCallback(
    () => setWireframeMode((value) => !value),
    [setWireframeMode],
  );
  const handleCameraAction = useCallback(
    (action: Parameters<typeof dispatchCameraAction>[0]) =>
      dispatchCameraAction(action),
    [dispatchCameraAction],
  );
  const handleToggleLearnMode = useCallback(() => {
    if (viewMode === 'compare') {
      setViewMode('male');
      if (activeSystemId !== 'skeletal' && activeSystemId !== 'muscular') {
        selectSystem('skeletal');
      }
      setLearningMode('guided');
      return;
    }
    if (learningMode === 'explore') {
      setLearningMode('guided');
    } else {
      setLearningMode('explore');
    }
  }, [activeSystemId, learningMode, selectSystem, setLearningMode, setViewMode, viewMode]);

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      loadLocalModelFile(file);
    }
    event.target.value = '';
  };

  const handleFemaleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      loadFemaleLocalModelFile(file);
    }
    event.target.value = '';
  };

  const compareSystemId: AnatomicalSystemId =
    activeSystemId === 'all' ? 'skeletal' : activeSystemId;
  const compareSystemLabel = (() => {
    switch (compareSystemId) {
      case 'organs':
        return 'Organs & Viscera';
      case 'ligaments':
        return 'Ligaments & Joints';
      case 'integumentary':
        return 'Skin (Integumentary)';
      default:
        return (
          systems.find((s) => s.id === compareSystemId)?.name.en ??
          'Skeletal System'
        );
    }
  })();

  const activeScopeLabel = useMemo(() => {
    if (viewMode === 'compare') {
      return `Compare · ${compareSystemLabel}`;
    }
    if (viewMode === 'female') {
      if (hasActiveFemaleMarrowOverlays) {
        return `Female · Multi-System (${activeFemaleMarrowOverlayKeys.length}/5)`;
      }
      if (isFemaleDuMuscularActive) {
        return 'Female · Lower Extremity';
      }
      return 'Female · Pelvis & Spine';
    }
    if (hasActiveMaleMarrowOverlays) {
      return `Male · Multi-System (${activeMaleMarrowOverlayKeys.length}/5)`;
    }
    if (combinedMode) {
      return 'Male · Combined Skeletal + Muscular';
    }
    if (isMuscularContextActive) {
      return 'Male · Muscular System';
    }
    return 'Full Body · Skeletal';
  }, [
    activeFemaleMarrowOverlayKeys.length,
    activeMaleMarrowOverlayKeys.length,
    combinedMode,
    compareSystemLabel,
    hasActiveFemaleMarrowOverlays,
    hasActiveMaleMarrowOverlays,
    isFemaleDuMuscularActive,
    isMuscularContextActive,
    viewMode,
  ]);

  const pendingFemaleNotice =
    viewMode === 'female' && !modelSource.url && femaleActiveConfig
      ? {
          title: `Female ${compareSystemLabel} Not Yet Bundled`,
          reason:
            femaleActiveConfig.pendingReason ??
            'No verified open-license full-body female 3D asset is bundled for this system yet.',
          candidateNote: femaleActiveConfig.candidateSourceNote,
          onSwitchToMale: () => setViewMode('male'),
        }
      : null;

  const effectiveSingleLocalUploadUrl =
    viewMode === 'female'
      ? (femaleLocalUploadSource?.url ?? null)
      : (localUploadSource?.url ?? null);

  // Desktop right contextual panel opens automatically when a structure is selected, or when pinned open
  const isDesktopRightPanelOpen =
    Boolean(selectedMesh) || Boolean(uploadError) || infoDrawerPinnedOpen;

  return (
    <div
      className={`relative flex min-h-screen flex-col overflow-x-hidden ${
        viewMode === 'compare'
          ? 'bg-[#F7F9FC] text-[#172033]'
          : 'bg-[#101C2C] text-[#172033] lg:h-screen lg:overflow-hidden'
      }`}
    >
      {/* Hidden local GLB/glTF inspection inputs */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".glb,.gltf"
        onChange={handleFileChange}
        className="sr-only"
        aria-label="Load a local GLB or glTF 3D anatomy model"
      />
      <input
        ref={femaleFileInputRef}
        type="file"
        accept=".glb,.gltf"
        onChange={handleFemaleFileChange}
        className="sr-only"
        aria-label="Load a local Female GLB or glTF 3D anatomy model"
      />

      {/* Shared Slim 56px Aetheris White Top Shell */}
      <AnatomyNavigation
        viewMode={viewMode}
        learningMode={learningMode}
        activeScopeLabel={activeScopeLabel}
        loadedMeshCount={loadedMeshCount}
        onChangeViewMode={(nextMode) => {
          if (viewMode === 'compare' && nextMode !== 'compare') {
            setFemaleSelectedMesh(null);
            if (
              compareSystemId !== 'skeletal' &&
              compareSystemId !== 'muscular'
            ) {
              selectSystem('skeletal');
            }
          }
          setViewMode(nextMode);
        }}
        onToggleLearnMode={handleToggleLearnMode}
        onRequestLocalUpload={handleRequestLocalUpload}
      />

      {viewMode === 'compare' ? (
        <AnatomyComparisonView
          systemId={compareSystemId}
          systemLabel={compareSystemLabel}
          maleConfig={maleActiveConfig}
          femaleConfig={femaleActiveConfig}
          layers={layers}
          hiddenMuscleGroups={hiddenMuscleGroups}
          maleSelectedMesh={selectedMesh}
          femaleSelectedMesh={femaleSelectedMesh}
          femaleLocalUpload={femaleLocalUploadSource}
          onSelectMaleMesh={handleSelectMeshFromCanvas}
          onClearMaleSelection={clearSelection}
          onSelectFemaleMesh={setFemaleSelectedMesh}
          onClearFemaleSelection={() => setFemaleSelectedMesh(null)}
          onRequestFemaleUpload={handleRequestFemaleUpload}
          onClearFemaleUpload={clearFemaleLocalModel}
          onSwitchSystem={(sys) => {
            setFemaleSelectedMesh(null);
            selectSystem(sys);
          }}
          onExitCompare={() => {
            setFemaleSelectedMesh(null);
            if (
              compareSystemId !== 'skeletal' &&
              compareSystemId !== 'muscular'
            ) {
              selectSystem('skeletal');
            }
            setViewMode('male');
          }}
        />
      ) : (
        <main className="relative flex flex-1 flex-col bg-[#101C2C] lg:block lg:min-h-0 lg:overflow-hidden">
          {/* Full-Bleed Deep Navy 3D Canvas Stage */}
          <div className="relative h-[54vh] min-h-[380px] w-full shrink-0 lg:h-full">
            <AnatomyViewer
              modelSource={modelSource}
              skeletalUrl={skeletalAssetConfig?.assetPath ?? null}
              muscularUrl={muscularAssetConfig?.assetPath ?? null}
              skeletalCoordinateFrame={skeletalAssetConfig?.coordinateFrame}
              muscularCoordinateFrame={muscularAssetConfig?.coordinateFrame}
              extraSystemMounts={activeExtraSystemMounts}
              duCategoryState={duCategoryState}
              duLateralityFilter={duLateralityFilter}
              duDepthFilter={duDepthFilter}
              shouldRenderSkeletal={shouldRenderSkeletal}
              shouldRenderMuscular={shouldRenderMuscular}
              localUploadUrl={effectiveSingleLocalUploadUrl}
              activeSystemLabel={activeSystem?.name.en ?? null}
              isActiveSystemAvailable={isActiveSystemAvailable}
              isModelLoading={isModelLoading}
              pendingRepresentationNotice={pendingFemaleNotice}
              defaultFocus={
                (hasActiveFemaleMarrowOverlays
                  ? DEFAULT_STAGE_CAMERA
                  : isFemaleDuMuscularActive
                    ? muscularAssetConfig?.defaultCamera
                    : skeletalAssetConfig?.defaultCamera) ?? DEFAULT_STAGE_CAMERA
              }
              layers={layers}
              hiddenMuscleGroups={hiddenMuscleGroups}
              cameraPreset={cameraPreset}
              presetVersion={presetVersion}
              cameraCommand={cameraCommand}
              autoRotate={autoRotate}
              showReferenceGrid={showReferenceGrid}
              showAnatomicalAxes={showAnatomicalAxes}
              wireframeMode={wireframeMode}
              selectedMeshName={selectedMesh?.meshNodeName ?? null}
              isolatedMeshName={isolatedMeshName}
              hiddenMeshNames={hiddenMeshNames}
              onSelectMesh={handleSelectMeshFromCanvas}
              onClearSelection={clearSelection}
              onSkeletalLoaded={handleSkeletalLoaded}
              onMuscularLoaded={handleMuscularLoaded}
              onExtraSystemLoaded={handleExtraSystemLoaded}
              onModelError={handleModelLoadError}
              onRequestLocalUpload={handleRequestLocalUpload}
              onShowSkeletalSystem={handleShowSkeletalSystem}
              onRestoreAllMeshes={restoreAllMeshes}
            />

            {/* Floating Top-Right / Top-Center Quick Camera Presets + Reset */}
            <div
              className={`pointer-events-auto absolute top-4 z-20 flex items-center gap-1.5 transition-all duration-200 ${
                isDesktopRightPanelOpen
                  ? 'right-4 lg:left-1/2 lg:right-auto lg:-translate-x-1/2'
                  : 'right-4'
              }`}
            >
              <div className="flex items-center gap-0.5 rounded-full border border-[#BAC7DF]/20 bg-[#253142]/88 p-1 backdrop-blur-md">
                {QUICK_CAMERA_PILLS.map((pill) => {
                  const isActive = cameraPreset === pill.id;
                  return (
                    <button
                      key={pill.id}
                      type="button"
                      onClick={() => selectCameraPreset(pill.id)}
                      aria-pressed={isActive}
                      className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors duration-150 ${
                        isActive
                          ? 'bg-[#2563EB] text-white'
                          : 'text-[#EBF1FF]/85 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      {pill.label}
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() => handleCameraAction('reset')}
                title="Reset camera view"
                aria-label="Reset camera"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-[#BAC7DF]/20 bg-[#253142]/88 text-[#EBF1FF] backdrop-blur-md transition-colors duration-150 hover:bg-[#2563EB] hover:text-white"
              >
                <Crosshair className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {/* Desktop Collapsed Right Contextual Hint Pill (unobstructed 3D viewport when no mesh selected) */}
            {!isDesktopRightPanelOpen ? (
              <button
                type="button"
                onClick={() => setInfoDrawerPinnedOpen(true)}
                className="hidden items-center gap-2 rounded-full border border-[#BAC7DF]/25 bg-[#253142]/88 px-3.5 py-2 text-[12.5px] font-medium text-[#EBF1FF] shadow-[0_8px_24px_rgba(0,0,0,0.28)] backdrop-blur-md transition-colors duration-150 hover:border-[#2563EB]/60 hover:bg-[#253142] lg:absolute lg:top-1/2 lg:right-4 lg:z-20 lg:flex lg:-translate-y-1/2"
              >
                <Info className="h-4 w-4 text-[#60A5FA]" aria-hidden="true" />
                <span>
                  {learningMode === 'quiz'
                    ? 'Click the target structure on the 3D model'
                    : 'Click any structure to view details'}
                </span>
              </button>
            ) : null}

            {/* Mobile Floating Compact Viewer Pill Inside 3D Stage */}
            <div className="pointer-events-none absolute inset-x-0 bottom-3 z-20 flex justify-center px-3 lg:hidden">
              <div className="pointer-events-auto">
                <AnatomyToolbar
                  cameraPreset={cameraPreset}
                  autoRotate={autoRotate}
                  showReferenceGrid={showReferenceGrid}
                  showAnatomicalAxes={showAnatomicalAxes}
                  wireframeMode={wireframeMode}
                  hasSelectedMesh={Boolean(selectedMesh)}
                  isSelectedMeshIsolated={isSelectedMeshIsolated}
                  isSelectedMeshHidden={isSelectedMeshHidden}
                  hasVisibilityOverrides={hasVisibilityOverrides}
                  onCameraAction={handleCameraAction}
                  onSelectPreset={selectCameraPreset}
                  onFocusSelected={focusSelectedMesh}
                  onToggleIsolateSelected={toggleIsolateSelected}
                  onToggleHideSelected={toggleHideSelected}
                  onRestoreAllMeshes={restoreAllMeshes}
                  onToggleAutoRotate={handleToggleAutoRotate}
                  onToggleGrid={handleToggleGrid}
                  onToggleAxes={handleToggleAxes}
                  onToggleWireframe={handleToggleWireframe}
                  onRequestLocalUpload={handleRequestLocalUpload}
                />
              </div>
            </div>
          </div>

          {/* Desktop Left Floating Light-Glass Systems & Multi-System Panel */}
          <div className="hidden lg:pointer-events-none lg:absolute lg:top-4 lg:bottom-20 lg:left-4 lg:z-20 lg:flex lg:flex-col">
            <div className="aetheris-scroll pointer-events-auto max-h-full overflow-y-auto pr-0.5">
              <AnatomyControls
                systems={systems}
                activeSystemId={activeSystemId}
                viewMode={viewMode}
                femaleAvailable={isFemaleAssetAvailableForCurrentSystem}
                isFemaleMuscularPending={isFemaleMuscularPending}
                isFemaleDuMuscularActive={isFemaleDuMuscularActive}
                duCategoryState={duCategoryState}
                duLateralityFilter={duLateralityFilter}
                duDepthFilter={duDepthFilter}
                maleMarrowOverlays={
                  viewMode === 'male' && !localUploadSource
                    ? maleMarrowOverlays
                    : undefined
                }
                activeMaleMarrowOverlayKeys={activeMaleMarrowOverlayKeys}
                femaleMarrowOverlays={
                  viewMode === 'female' && !femaleLocalUploadSource
                    ? femaleMarrowOverlays
                    : undefined
                }
                activeFemaleMarrowOverlayKeys={activeFemaleMarrowOverlayKeys}
                canUseCombinedMode={canUseCombinedMode}
                combinedMode={combinedMode}
                isMuscularActive={isMuscularContextActive}
                layers={filteredLayers}
                hiddenMuscleGroups={hiddenMuscleGroups}
                selectedMeshName={selectedMesh?.meshNodeName ?? null}
                hiddenMeshNames={hiddenMeshNames}
                isolatedMeshName={isolatedMeshName}
                learningMode={learningMode}
                guidedTracks={guidedTracks}
                activeTrack={activeTrack}
                activeStepIndex={activeStepIndex}
                muscularGuidedTracks={muscularGuidedTracks}
                activeMuscularTrack={activeMuscularTrack}
                activeMuscularStepIndex={activeMuscularStepIndex}
                quizDifficulty={quizDifficulty}
                quizRound={quizRound}
                progress={progress}
                muscularProgress={muscularProgress}
                onSelectSystem={selectSystem}
                onChangeViewMode={setViewMode}
                onToggleCombinedMode={toggleCombinedMode}
                onRequestLocalUpload={handleRequestLocalUpload}
                onToggleLayerVisibility={toggleLayerVisibility}
                onChangeLayerOpacity={setLayerOpacity}
                onToggleMuscleGroupVisibility={toggleMuscleGroupVisibility}
                onToggleDuCategoryVisibility={toggleDuCategoryVisibility}
                onChangeDuCategoryOpacity={setDuCategoryOpacity}
                onApplyDuViewPreset={applyDuViewPreset}
                onChangeDuLateralityFilter={setDuLateralityFilter}
                onChangeDuDepthFilter={setDuDepthFilter}
                onToggleMaleMarrowOverlay={toggleMaleMarrowOverlay}
                onChangeMaleMarrowOverlayOpacity={setMaleMarrowOverlayOpacity}
                onApplyMaleMarrowPreset={applyMaleMarrowPreset}
                onToggleFemaleMarrowOverlay={toggleFemaleMarrowOverlay}
                onChangeFemaleMarrowOverlayOpacity={
                  setFemaleMarrowOverlayOpacity
                }
                onApplyFemaleMarrowPreset={applyFemaleMarrowPreset}
                onSelectStructure={handleSelectStructureFocused}
                onShowHiddenMesh={showMeshByName}
                onRestoreAllMeshes={restoreAllMeshes}
                onChangeLearningMode={setLearningMode}
                onSelectGuidedTrack={selectGuidedTrack}
                onGoToGuidedStep={goToGuidedStep}
                onSelectMuscularGuidedTrack={selectMuscularGuidedTrack}
                onGoToMuscularGuidedStep={goToMuscularGuidedStep}
                onChangeQuizDifficulty={changeQuizDifficulty}
                onNextQuizQuestion={handleNextQuizQuestion}
                onRevealQuizAnswer={revealQuizAnswer}
              />
            </div>
          </div>

          {/* Desktop Right Contextual Structure Info Drawer (Light Glass) */}
          {isDesktopRightPanelOpen ? (
            <div className="hidden lg:pointer-events-none lg:absolute lg:top-4 lg:right-4 lg:bottom-20 lg:z-20 lg:flex lg:flex-col">
              <div className="aetheris-scroll pointer-events-auto max-h-full overflow-y-auto pl-0.5">
                <AnatomyInfoPanel
                  selectedMesh={selectedMesh}
                  activeSystem={activeSystem}
                  activeAssetConfig={
                    isMuscularContextActive
                      ? muscularAssetConfig
                      : skeletalAssetConfig
                  }
                  viewMode={viewMode}
                  isMuscularActive={isMuscularContextActive}
                  isFemaleMuscularPending={isFemaleMuscularPending}
                  activeMaleMarrowOverlayKeys={activeMaleMarrowOverlayKeys}
                  activeFemaleMarrowOverlayKeys={activeFemaleMarrowOverlayKeys}
                  modelSource={modelSource}
                  loadedMeshCount={loadedMeshCount}
                  isSelectedMeshIsolated={isSelectedMeshIsolated}
                  isSelectedMeshHidden={isSelectedMeshHidden}
                  progress={progress}
                  muscularProgress={muscularProgress}
                  uploadError={uploadError}
                  onFocusSelected={focusSelectedMesh}
                  onToggleIsolateSelected={toggleIsolateSelected}
                  onToggleHideSelected={toggleHideSelected}
                  onNavigateToRelatedBone={navigateToRelatedBone}
                  onClearSelection={() => {
                    clearSelection();
                    setInfoDrawerPinnedOpen(false);
                  }}
                  onClearLocalModel={
                    viewMode === 'female'
                      ? clearFemaleLocalModel
                      : clearLocalModel
                  }
                />
              </div>
            </div>
          ) : null}

          {/* Desktop Bottom-Center Sleek Pill Viewer Dock */}
          <div className="hidden lg:pointer-events-none lg:absolute lg:inset-x-0 lg:bottom-4 lg:z-20 lg:flex lg:justify-center">
            <div className="pointer-events-auto">
              <AnatomyToolbar
                cameraPreset={cameraPreset}
                autoRotate={autoRotate}
                showReferenceGrid={showReferenceGrid}
                showAnatomicalAxes={showAnatomicalAxes}
                wireframeMode={wireframeMode}
                hasSelectedMesh={Boolean(selectedMesh)}
                isSelectedMeshIsolated={isSelectedMeshIsolated}
                isSelectedMeshHidden={isSelectedMeshHidden}
                hasVisibilityOverrides={hasVisibilityOverrides}
                onCameraAction={handleCameraAction}
                onSelectPreset={selectCameraPreset}
                onFocusSelected={focusSelectedMesh}
                onToggleIsolateSelected={toggleIsolateSelected}
                onToggleHideSelected={toggleHideSelected}
                onRestoreAllMeshes={restoreAllMeshes}
                onToggleAutoRotate={handleToggleAutoRotate}
                onToggleGrid={handleToggleGrid}
                onToggleAxes={handleToggleAxes}
                onToggleWireframe={handleToggleWireframe}
                onRequestLocalUpload={handleRequestLocalUpload}
              />
            </div>
          </div>

          {/* Mobile Crisp White Bottom Sheet (Systems / Structure Info Tabs) */}
          <section
            aria-label="Mobile anatomy systems and structure details"
            className="z-20 flex flex-1 flex-col gap-3 rounded-t-3xl border-t border-[#D6E3FB] bg-white px-4 pt-3 pb-8 text-[#172033] shadow-[0_-12px_32px_rgba(16,28,44,0.28)] lg:hidden"
          >
            <div
              className="mx-auto h-1 w-10 rounded-full bg-[#BAC7DF]"
              aria-hidden="true"
            />

            <div
              role="tablist"
              aria-label="Mobile workspace sheet tabs"
              className="grid grid-cols-2 gap-1 rounded-xl border border-[#D6E3FB] bg-[#F7F9FC] p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mobileSheetTab === 'systems'}
                onClick={() => setMobileSheetTab('systems')}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-[12.5px] font-semibold transition-colors ${
                  mobileSheetTab === 'systems'
                    ? 'bg-white text-[#2563EB] shadow-xs'
                    : 'text-[#525F73]'
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Systems &amp; Layers</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mobileSheetTab === 'info'}
                onClick={() => setMobileSheetTab('info')}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-[12.5px] font-semibold transition-colors ${
                  mobileSheetTab === 'info'
                    ? 'bg-white text-[#2563EB] shadow-xs'
                    : 'text-[#525F73]'
                }`}
              >
                <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {selectedMesh ? 'Selected Details' : 'Structure Info'}
                </span>
              </button>
            </div>

            {mobileSheetTab === 'systems' ? (
              <AnatomyControls
                systems={systems}
                activeSystemId={activeSystemId}
                viewMode={viewMode}
                femaleAvailable={isFemaleAssetAvailableForCurrentSystem}
                isFemaleMuscularPending={isFemaleMuscularPending}
                isFemaleDuMuscularActive={isFemaleDuMuscularActive}
                duCategoryState={duCategoryState}
                duLateralityFilter={duLateralityFilter}
                duDepthFilter={duDepthFilter}
                maleMarrowOverlays={
                  viewMode === 'male' && !localUploadSource
                    ? maleMarrowOverlays
                    : undefined
                }
                activeMaleMarrowOverlayKeys={activeMaleMarrowOverlayKeys}
                femaleMarrowOverlays={
                  viewMode === 'female' && !femaleLocalUploadSource
                    ? femaleMarrowOverlays
                    : undefined
                }
                activeFemaleMarrowOverlayKeys={activeFemaleMarrowOverlayKeys}
                canUseCombinedMode={canUseCombinedMode}
                combinedMode={combinedMode}
                isMuscularActive={isMuscularContextActive}
                layers={filteredLayers}
                hiddenMuscleGroups={hiddenMuscleGroups}
                selectedMeshName={selectedMesh?.meshNodeName ?? null}
                hiddenMeshNames={hiddenMeshNames}
                isolatedMeshName={isolatedMeshName}
                learningMode={learningMode}
                guidedTracks={guidedTracks}
                activeTrack={activeTrack}
                activeStepIndex={activeStepIndex}
                muscularGuidedTracks={muscularGuidedTracks}
                activeMuscularTrack={activeMuscularTrack}
                activeMuscularStepIndex={activeMuscularStepIndex}
                quizDifficulty={quizDifficulty}
                quizRound={quizRound}
                progress={progress}
                muscularProgress={muscularProgress}
                onSelectSystem={selectSystem}
                onChangeViewMode={setViewMode}
                onToggleCombinedMode={toggleCombinedMode}
                onRequestLocalUpload={handleRequestLocalUpload}
                onToggleLayerVisibility={toggleLayerVisibility}
                onChangeLayerOpacity={setLayerOpacity}
                onToggleMuscleGroupVisibility={toggleMuscleGroupVisibility}
                onToggleDuCategoryVisibility={toggleDuCategoryVisibility}
                onChangeDuCategoryOpacity={setDuCategoryOpacity}
                onApplyDuViewPreset={applyDuViewPreset}
                onChangeDuLateralityFilter={setDuLateralityFilter}
                onChangeDuDepthFilter={setDuDepthFilter}
                onToggleMaleMarrowOverlay={toggleMaleMarrowOverlay}
                onChangeMaleMarrowOverlayOpacity={setMaleMarrowOverlayOpacity}
                onApplyMaleMarrowPreset={applyMaleMarrowPreset}
                onToggleFemaleMarrowOverlay={toggleFemaleMarrowOverlay}
                onChangeFemaleMarrowOverlayOpacity={
                  setFemaleMarrowOverlayOpacity
                }
                onApplyFemaleMarrowPreset={applyFemaleMarrowPreset}
                onSelectStructure={handleSelectStructureFocused}
                onShowHiddenMesh={showMeshByName}
                onRestoreAllMeshes={restoreAllMeshes}
                onChangeLearningMode={setLearningMode}
                onSelectGuidedTrack={selectGuidedTrack}
                onGoToGuidedStep={goToGuidedStep}
                onSelectMuscularGuidedTrack={selectMuscularGuidedTrack}
                onGoToMuscularGuidedStep={goToMuscularGuidedStep}
                onChangeQuizDifficulty={changeQuizDifficulty}
                onNextQuizQuestion={handleNextQuizQuestion}
                onRevealQuizAnswer={revealQuizAnswer}
              />
            ) : (
              <AnatomyInfoPanel
                selectedMesh={selectedMesh}
                activeSystem={activeSystem}
                activeAssetConfig={
                  isMuscularContextActive
                    ? muscularAssetConfig
                    : skeletalAssetConfig
                }
                viewMode={viewMode}
                isMuscularActive={isMuscularContextActive}
                isFemaleMuscularPending={isFemaleMuscularPending}
                activeMaleMarrowOverlayKeys={activeMaleMarrowOverlayKeys}
                activeFemaleMarrowOverlayKeys={activeFemaleMarrowOverlayKeys}
                modelSource={modelSource}
                loadedMeshCount={loadedMeshCount}
                isSelectedMeshIsolated={isSelectedMeshIsolated}
                isSelectedMeshHidden={isSelectedMeshHidden}
                progress={progress}
                muscularProgress={muscularProgress}
                uploadError={uploadError}
                onFocusSelected={focusSelectedMesh}
                onToggleIsolateSelected={toggleIsolateSelected}
                onToggleHideSelected={toggleHideSelected}
                onNavigateToRelatedBone={navigateToRelatedBone}
                onClearSelection={clearSelection}
                onClearLocalModel={
                  viewMode === 'female'
                    ? clearFemaleLocalModel
                    : clearLocalModel
                }
              />
            )}
          </section>
        </main>
      )}
    </div>
  );
}

export default AnatomyPage;

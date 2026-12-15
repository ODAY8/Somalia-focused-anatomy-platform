import { useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { Box, ShieldCheck } from 'lucide-react';
import { Badge, ErrorBoundary } from '@/components/ui';
import { useAnatomyViewerState } from '@/hooks';
import { anatomyService } from '@/services';
import type { AnatomicalSystemId, SupportedLocale } from '@/types';
import { AnatomyControls } from './AnatomyControls';
import { AnatomyLayerManager } from './AnatomyLayerManager';
import { AnatomyScene } from './AnatomyScene';
import { AnatomyStructureInfo } from './AnatomyStructureInfo';
import { BodySystemSelector } from './BodySystemSelector';

export interface AnatomyViewerProps {
  readonly initialSystemId?: AnatomicalSystemId | 'all';
  readonly locale?: SupportedLocale;
}

/**
 * Primary 3D Anatomy Viewer workstation orchestrating the WebGL Canvas,
 * camera controls, body system filtering, layer management, and structure inspection.
 */
export function AnatomyViewer({
  initialSystemId = 'all',
  locale = 'en',
}: AnatomyViewerProps) {
  const model = useMemo(() => anatomyService.getPrimaryModelManifest(), []);
  const systems = useMemo(() => anatomyService.getBodySystems(), []);

  const {
    viewerState,
    visibleLayers,
    cameraResetVersion,
    setActiveSystemId,
    setSelectedStructureId,
    setHoveredStructureId,
    selectCameraPreset,
    setShowReferenceGrid,
    setShowAnatomicalAxes,
    setWireframeMode,
    toggleLayerVisibility,
    setLayerOpacity,
    showAllLayers,
    hideAllLayers,
    resetView,
  } = useAnatomyViewerState({ initialSystemId, locale });

  const selectedStructure = useMemo(
    () =>
      viewerState.selectedStructureId
        ? anatomyService.getStructureById(viewerState.selectedStructureId)
        : null,
    [viewerState.selectedStructureId],
  );

  return (
    <section
      aria-label="3D Anatomy Viewer Workstation"
      className="space-y-4"
    >
      {/* Top Viewport Controls */}
      <AnatomyControls
        cameraPreset={viewerState.cameraPreset}
        showReferenceGrid={viewerState.showReferenceGrid}
        showAnatomicalAxes={viewerState.showAnatomicalAxes}
        wireframeMode={viewerState.wireframeMode}
        onSelectPreset={selectCameraPreset}
        onToggleGrid={() => setShowReferenceGrid((value) => !value)}
        onToggleAxes={() => setShowAnatomicalAxes((value) => !value)}
        onToggleWireframe={() => setWireframeMode((value) => !value)}
        onResetView={resetView}
      />

      {/* Responsive Three-Column Scientific Workstation */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* Left Control Rail: Systems & Layers */}
        <div className="space-y-4 xl:col-span-3">
          <BodySystemSelector
            systems={systems}
            activeSystemId={viewerState.activeSystemId}
            locale={locale}
            onSelectSystem={setActiveSystemId}
          />
          <AnatomyLayerManager
            layers={visibleLayers}
            locale={locale}
            onToggleVisibility={toggleLayerVisibility}
            onChangeOpacity={setLayerOpacity}
            onShowAll={showAllLayers}
            onHideAll={hideAllLayers}
          />
        </div>

        {/* Center Clinical 3D Viewport */}
        <div className="xl:col-span-6">
          <div className="relative flex h-[440px] flex-col overflow-hidden rounded-xl border border-navy-border bg-viewport shadow-elevated sm:h-[520px] xl:h-[640px]">
            {/* Top-Left Telemetry Overlay */}
            <div className="pointer-events-none absolute top-3.5 left-3.5 z-10 flex flex-wrap items-center gap-2">
              <Badge variant="navy" className="bg-viewport-elevated/90 backdrop-blur-sm">
                <Box className="h-3 w-3 text-medical-blue" aria-hidden="true" />
                <span>3D Stage Ready ({model.format.toUpperCase()} / glTF)</span>
              </Badge>
              <Badge variant="navy" className="bg-viewport-elevated/90 font-mono text-[11px]">
                Camera: {viewerState.cameraPreset}
              </Badge>
            </div>

            {/* Interactive Three.js / React Three Fiber Canvas */}
            <ErrorBoundary
              title="3D WebGL viewport unavailable"
              description="Unable to initialize the WebGL rendering context on this device. Ensure hardware acceleration is enabled."
            >
              <Canvas
                dpr={[1, 2]}
                camera={{
                  position: [...model.defaultCamera.position],
                  fov: 42,
                  near: 0.05,
                  far: 100,
                }}
                gl={{ antialias: true, powerPreference: 'high-performance' }}
                className="h-full w-full"
              >
                <AnatomyScene
                  model={model}
                  layers={visibleLayers}
                  cameraPreset={viewerState.cameraPreset}
                  cameraResetVersion={cameraResetVersion}
                  showReferenceGrid={viewerState.showReferenceGrid}
                  showAnatomicalAxes={viewerState.showAnatomicalAxes}
                  wireframeMode={viewerState.wireframeMode}
                  onSelectMesh={setSelectedStructureId}
                  onHoverMesh={setHoveredStructureId}
                />
              </Canvas>
            </ErrorBoundary>

            {/* Bottom Scientific Integrity Banner (when no licensed GLB asset is loaded yet) */}
            {!model.sourceUrl ? (
              <div className="pointer-events-none absolute inset-x-3.5 bottom-3.5 z-10">
                <div className="rounded-lg border border-navy-border bg-viewport-elevated/92 px-4 py-3 text-ink-inverse backdrop-blur-md">
                  <div className="flex items-start gap-2.5">
                    <ShieldCheck
                      className="mt-0.5 h-4 w-4 shrink-0 text-medical-blue"
                      aria-hidden="true"
                    />
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-xs font-semibold text-ink-inverse">
                        Calibrated 3D Anatomical Stage — Awaiting Licensed GLB/glTF Asset
                      </p>
                      <p className="text-[11px] leading-relaxed text-ink-inverse-muted">
                        Drag to orbit, scroll to zoom, and switch anatomical camera presets above.
                        Placeholder geometry is intentionally omitted to uphold medical accuracy
                        until scientifically reviewed human anatomy models are integrated.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        </div>

        {/* Right Reference Rail: Structure Information */}
        <div className="xl:col-span-3">
          <AnatomyStructureInfo
            structure={selectedStructure}
            locale={locale}
          />
        </div>
      </div>
    </section>
  );
}

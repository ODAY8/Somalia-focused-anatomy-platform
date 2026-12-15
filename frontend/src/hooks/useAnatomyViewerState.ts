import { useCallback, useMemo, useState } from 'react';
import { anatomyService } from '@/services';
import type {
  AnatomicalLayer,
  AnatomicalSystemId,
  AnatomyViewerState,
  CameraViewPreset,
  SupportedLocale,
} from '@/types';

export interface UseAnatomyViewerOptions {
  readonly initialSystemId?: AnatomicalSystemId | 'all';
  readonly locale?: SupportedLocale;
}

export function useAnatomyViewerState(options: UseAnatomyViewerOptions = {}) {
  const initialSystemId = options.initialSystemId ?? 'all';
  const locale = options.locale ?? 'en';

  const [activeSystemId, setActiveSystemId] = useState<
    AnatomicalSystemId | 'all'
  >(initialSystemId);
  const [selectedStructureId, setSelectedStructureId] = useState<string | null>(
    null,
  );
  const [hoveredStructureId, setHoveredStructureId] = useState<string | null>(
    null,
  );
  const [cameraPreset, setCameraPreset] =
    useState<CameraViewPreset>('anterior');
  const [cameraResetVersion, setCameraResetVersion] = useState<number>(0);
  const [showReferenceGrid, setShowReferenceGrid] = useState<boolean>(true);
  const [showAnatomicalAxes, setShowAnatomicalAxes] = useState<boolean>(true);
  const [wireframeMode, setWireframeMode] = useState<boolean>(false);

  const [layers, setLayers] = useState<readonly AnatomicalLayer[]>(() =>
    anatomyService.getDefaultLayers('all'),
  );

  const visibleLayers = useMemo(() => {
    if (activeSystemId === 'all') {
      return layers;
    }
    return layers.filter((layer) => layer.systemId === activeSystemId);
  }, [layers, activeSystemId]);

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

  const showAllLayers = useCallback(() => {
    setLayers((previous) =>
      previous.map((layer) => ({ ...layer, visible: true, opacity: 1 })),
    );
  }, []);

  const hideAllLayers = useCallback(() => {
    setLayers((previous) =>
      previous.map((layer) => ({ ...layer, visible: false })),
    );
  }, []);

  const selectCameraPreset = useCallback((preset: CameraViewPreset) => {
    setCameraPreset(preset);
    setCameraResetVersion((value) => value + 1);
  }, []);

  const resetView = useCallback(() => {
    setCameraPreset('anterior');
    setCameraResetVersion((value) => value + 1);
    setSelectedStructureId(null);
    setHoveredStructureId(null);
    setWireframeMode(false);
    setShowReferenceGrid(true);
    setShowAnatomicalAxes(true);
  }, []);

  const viewerState: AnatomyViewerState = useMemo(
    () => ({
      activeSystemId,
      selectedStructureId,
      hoveredStructureId,
      cameraPreset,
      showReferenceGrid,
      showAnatomicalAxes,
      wireframeMode,
      locale,
    }),
    [
      activeSystemId,
      selectedStructureId,
      hoveredStructureId,
      cameraPreset,
      showReferenceGrid,
      showAnatomicalAxes,
      wireframeMode,
      locale,
    ],
  );

  return {
    viewerState,
    layers,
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
  } as const;
}

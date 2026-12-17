import { memo } from 'react';
import {
  Compass,
  Crosshair,
  Eye,
  EyeOff,
  Focus,
  Grid3X3,
  Orbit,
  RotateCcw,
  RotateCw,
  Scan,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type {
  CameraActionType,
  CameraViewPreset,
} from '@/features/anatomy/types';

interface PresetButton {
  readonly id: CameraViewPreset;
  readonly label: string;
}

const VIEW_PRESETS: readonly PresetButton[] = [
  { id: 'anterior', label: 'Ant' },
  { id: 'posterior', label: 'Post' },
  { id: 'lateral-left', label: 'Left' },
  { id: 'lateral-right', label: 'Right' },
  { id: 'superior', label: 'Top' },
] as const;

export interface AnatomyToolbarProps {
  readonly cameraPreset: CameraViewPreset;
  readonly autoRotate: boolean;
  readonly showReferenceGrid: boolean;
  readonly showAnatomicalAxes: boolean;
  readonly wireframeMode: boolean;
  readonly hasSelectedMesh: boolean;
  readonly isSelectedMeshIsolated: boolean;
  readonly isSelectedMeshHidden: boolean;
  readonly hasVisibilityOverrides: boolean;
  readonly onCameraAction: (action: CameraActionType) => void;
  readonly onSelectPreset: (preset: CameraViewPreset) => void;
  readonly onFocusSelected: () => void;
  readonly onToggleIsolateSelected: () => void;
  readonly onToggleHideSelected: () => void;
  readonly onRestoreAllMeshes: () => void;
  readonly onToggleAutoRotate: () => void;
  readonly onToggleGrid: () => void;
  readonly onToggleAxes: () => void;
  readonly onToggleWireframe: () => void;
  readonly onRequestLocalUpload: () => void;
}

/**
 * Aetheris pill-shaped dark-glass floating viewer dock (`#253142/92`)
 * anchoring essential 3D camera, isolation, visibility, and stage controls
 * cleanly at the bottom-center of the Deep Navy viewport.
 */
export const AnatomyToolbar = memo(function AnatomyToolbar({
  cameraPreset,
  autoRotate,
  showReferenceGrid,
  showAnatomicalAxes,
  wireframeMode,
  hasSelectedMesh,
  isSelectedMeshIsolated,
  isSelectedMeshHidden,
  hasVisibilityOverrides,
  onCameraAction,
  onSelectPreset,
  onFocusSelected,
  onToggleIsolateSelected,
  onToggleHideSelected,
  onRestoreAllMeshes,
  onToggleAutoRotate,
  onToggleGrid,
  onToggleAxes,
  onToggleWireframe,
}: AnatomyToolbarProps) {
  return (
    <nav
      role="toolbar"
      aria-label="3D anatomy camera and bone interaction controls"
      className="flex flex-wrap items-center justify-center gap-1 rounded-full border border-[#BAC7DF]/20 bg-[#253142]/92 px-2.5 py-1.5 text-[#EBF1FF] shadow-[0_14px_36px_rgba(8,14,26,0.48)] backdrop-blur-md"
    >
      {/* Orbit & Zoom */}
      <div className="flex items-center gap-0.5 pr-1 sm:border-r sm:border-[#BAC7DF]/20">
        <button
          type="button"
          onClick={onToggleAutoRotate}
          aria-pressed={autoRotate}
          title="Toggle continuous orbit"
          aria-label="Toggle continuous orbit"
          className={`inline-flex h-8 items-center gap-1.5 rounded-full px-2.5 text-[12px] font-semibold transition-colors duration-150 ${
            autoRotate
              ? 'bg-[#2563EB] text-white shadow-[0_2px_10px_rgba(37,99,235,0.4)]'
              : 'text-[#EBF1FF] hover:bg-[#101C2C]/70'
          }`}
        >
          <Orbit className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">Rotate</span>
        </button>
        <button
          type="button"
          onClick={() => onCameraAction('zoom-in')}
          title="Zoom in"
          aria-label="Zoom in"
          className="flex h-8 w-8 items-center justify-center rounded-full text-[#EBF1FF]/85 transition-colors duration-150 hover:bg-[#101C2C]/70 hover:text-white"
        >
          <ZoomIn className="h-4 w-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => onCameraAction('zoom-out')}
          title="Zoom out"
          aria-label="Zoom out"
          className="flex h-8 w-8 items-center justify-center rounded-full text-[#EBF1FF]/85 transition-colors duration-150 hover:bg-[#101C2C]/70 hover:text-white"
        >
          <ZoomOut className="h-4 w-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => onCameraAction('rotate-left')}
          title="Rotate left"
          aria-label="Rotate left"
          className="hidden h-8 w-8 items-center justify-center rounded-full text-[#EBF1FF]/85 transition-colors duration-150 hover:bg-[#101C2C]/70 hover:text-white md:flex"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => onCameraAction('rotate-right')}
          title="Rotate right"
          aria-label="Rotate right"
          className="hidden h-8 w-8 items-center justify-center rounded-full text-[#EBF1FF]/85 transition-colors duration-150 hover:bg-[#101C2C]/70 hover:text-white md:flex"
        >
          <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      {/* Selected Structure Actions: Focus, Isolate, Hide/Show, Restore All */}
      <div className="flex items-center gap-0.5 pr-1 sm:border-r sm:border-[#BAC7DF]/20">
        <button
          type="button"
          disabled={!hasSelectedMesh}
          onClick={onFocusSelected}
          title="Focus camera on selected structure"
          aria-label="Focus camera on selected structure"
          className="flex h-8 w-8 items-center justify-center rounded-full text-[#EBF1FF] transition-colors duration-150 hover:bg-[#101C2C]/70 hover:text-white disabled:opacity-45"
        >
          <Crosshair className="h-4 w-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          disabled={!hasSelectedMesh}
          onClick={onToggleIsolateSelected}
          aria-pressed={isSelectedMeshIsolated}
          title={
            isSelectedMeshIsolated
              ? 'Exit structure isolation'
              : 'Isolate selected structure'
          }
          aria-label={
            isSelectedMeshIsolated
              ? 'Exit structure isolation'
              : 'Isolate selected structure'
          }
          className={`inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-[12px] font-semibold transition-colors duration-150 disabled:opacity-45 ${
            isSelectedMeshIsolated
              ? 'bg-[#2563EB] text-white'
              : 'text-[#EBF1FF] hover:bg-[#101C2C]/70 hover:text-white'
          }`}
        >
          <Focus className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">Isolate</span>
        </button>
        <button
          type="button"
          disabled={!hasSelectedMesh}
          onClick={onToggleHideSelected}
          aria-pressed={isSelectedMeshHidden}
          title={
            isSelectedMeshHidden
              ? 'Show selected structure'
              : 'Hide selected structure'
          }
          aria-label={
            isSelectedMeshHidden
              ? 'Show selected structure'
              : 'Hide selected structure'
          }
          className={`flex h-8 w-8 items-center justify-center rounded-full transition-colors duration-150 disabled:opacity-45 ${
            isSelectedMeshHidden
              ? 'bg-[#FEF3C7] text-[#78350F]'
              : 'text-[#EBF1FF] hover:bg-[#101C2C]/70 hover:text-white'
          }`}
        >
          {isSelectedMeshHidden ? (
            <Eye className="h-4 w-4" aria-hidden="true" />
          ) : (
            <EyeOff className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
        {hasVisibilityOverrides ? (
          <button
            type="button"
            onClick={onRestoreAllMeshes}
            className="rounded-full bg-[#2563EB] px-2.5 py-1 text-[11.5px] font-semibold text-white transition-colors duration-150 hover:bg-[#1D4ED8]"
          >
            Restore All
          </button>
        ) : null}
      </div>

      {/* Anatomical View Presets */}
      <div className="hidden items-center gap-0.5 pr-1 lg:flex lg:border-r lg:border-[#BAC7DF]/20">
        {VIEW_PRESETS.map((preset) => {
          const isActive = cameraPreset === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => onSelectPreset(preset.id)}
              aria-pressed={isActive}
              className={`rounded-full px-2.5 py-1 text-[11.5px] font-semibold transition-colors duration-150 ${
                isActive
                  ? 'bg-[#2563EB] text-white'
                  : 'text-[#EBF1FF]/75 hover:bg-[#101C2C]/70 hover:text-white'
              }`}
            >
              {preset.label}
            </button>
          );
        })}
      </div>

      {/* Stage Toggles */}
      <div className="hidden items-center gap-0.5 pr-1 md:flex md:border-r md:border-[#BAC7DF]/20">
        <button
          type="button"
          onClick={onToggleGrid}
          aria-pressed={showReferenceGrid}
          title="Toggle reference grid"
          aria-label="Toggle reference grid"
          className={`flex h-8 w-8 items-center justify-center rounded-full transition-colors duration-150 ${
            showReferenceGrid
              ? 'bg-white/14 text-[#93C5FD]'
              : 'text-[#EBF1FF]/60 hover:bg-[#101C2C]/70 hover:text-white'
          }`}
        >
          <Grid3X3 className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={onToggleAxes}
          aria-pressed={showAnatomicalAxes}
          title="Toggle anatomical axes"
          aria-label="Toggle anatomical axes"
          className={`flex h-8 w-8 items-center justify-center rounded-full transition-colors duration-150 ${
            showAnatomicalAxes
              ? 'bg-white/14 text-[#93C5FD]'
              : 'text-[#EBF1FF]/60 hover:bg-[#101C2C]/70 hover:text-white'
          }`}
        >
          <Compass className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={onToggleWireframe}
          aria-pressed={wireframeMode}
          title="Toggle wireframe"
          aria-label="Toggle wireframe"
          className={`flex h-8 w-8 items-center justify-center rounded-full transition-colors duration-150 ${
            wireframeMode
              ? 'bg-white/14 text-[#93C5FD]'
              : 'text-[#EBF1FF]/60 hover:bg-[#101C2C]/70 hover:text-white'
          }`}
        >
          <Scan className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      {/* Reset View */}
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onCameraAction('reset')}
          className="rounded-full px-2.5 py-1.5 text-[12px] font-semibold text-[#EBF1FF] transition-colors duration-150 hover:bg-[#101C2C]/70"
        >
          Reset view
        </button>
      </div>
    </nav>
  );
});

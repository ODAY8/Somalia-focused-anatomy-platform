import { Compass, Grid3X3, RotateCcw, Scan } from 'lucide-react';
import type { CameraViewPreset } from '@/types';

interface PresetOption {
  readonly id: CameraViewPreset;
  readonly label: string;
}

const PRESET_OPTIONS: readonly PresetOption[] = [
  { id: 'anterior', label: 'Anterior' },
  { id: 'posterior', label: 'Posterior' },
  { id: 'lateral-left', label: 'Left Lat.' },
  { id: 'lateral-right', label: 'Right Lat.' },
  { id: 'superior', label: 'Superior' },
  { id: 'isometric', label: 'Isometric' },
] as const;

export interface AnatomyControlsProps {
  readonly cameraPreset: CameraViewPreset;
  readonly showReferenceGrid: boolean;
  readonly showAnatomicalAxes: boolean;
  readonly wireframeMode: boolean;
  readonly onSelectPreset: (preset: CameraViewPreset) => void;
  readonly onToggleGrid: () => void;
  readonly onToggleAxes: () => void;
  readonly onToggleWireframe: () => void;
  readonly onResetView: () => void;
}

export function AnatomyControls({
  cameraPreset,
  showReferenceGrid,
  showAnatomicalAxes,
  wireframeMode,
  onSelectPreset,
  onToggleGrid,
  onToggleAxes,
  onToggleWireframe,
  onResetView,
}: AnatomyControlsProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line-subtle bg-surface px-3.5 py-2.5 shadow-card">
      {/* Camera Orientation Presets */}
      <div
        className="flex flex-wrap items-center gap-1"
        role="group"
        aria-label="Anatomical camera presets"
      >
        <span className="mr-1.5 hidden font-mono text-[11px] uppercase tracking-wider text-ink-muted sm:inline">
          View
        </span>
        {PRESET_OPTIONS.map((preset) => {
          const isActive = cameraPreset === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => onSelectPreset(preset.id)}
              aria-pressed={isActive}
              className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                isActive
                  ? 'bg-medical-blue text-ink-inverse shadow-xs'
                  : 'bg-surface-subtle text-ink-secondary hover:bg-soft-blue hover:text-medical-blue'
              }`}
            >
              {preset.label}
            </button>
          );
        })}
      </div>

      {/* Viewport Instrumentation Toggles */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={onToggleGrid}
          aria-pressed={showReferenceGrid}
          className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors ${
            showReferenceGrid
              ? 'border-soft-blue-border bg-soft-blue text-medical-blue'
              : 'border-line-subtle bg-surface text-ink-secondary hover:bg-surface-subtle'
          }`}
        >
          <Grid3X3 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Grid</span>
        </button>

        <button
          type="button"
          onClick={onToggleAxes}
          aria-pressed={showAnatomicalAxes}
          className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors ${
            showAnatomicalAxes
              ? 'border-soft-blue-border bg-soft-blue text-medical-blue'
              : 'border-line-subtle bg-surface text-ink-secondary hover:bg-surface-subtle'
          }`}
        >
          <Compass className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Axes</span>
        </button>

        <button
          type="button"
          onClick={onToggleWireframe}
          aria-pressed={wireframeMode}
          className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors ${
            wireframeMode
              ? 'border-soft-blue-border bg-soft-blue text-medical-blue'
              : 'border-line-subtle bg-surface text-ink-secondary hover:bg-surface-subtle'
          }`}
        >
          <Scan className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Wireframe</span>
        </button>

        <button
          type="button"
          onClick={onResetView}
          className="inline-flex items-center gap-1.5 rounded-md border border-line-default bg-surface px-2.5 py-1.5 text-xs font-medium text-ink-primary transition-colors hover:bg-surface-subtle"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Reset</span>
        </button>
      </div>
    </div>
  );
}

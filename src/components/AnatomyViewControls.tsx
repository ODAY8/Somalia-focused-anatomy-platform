import React, { useState } from 'react';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Contrast,
  Layers,
  RotateCcw,
} from 'lucide-react';

export type CameraViewPreset =
  | 'front'
  | 'back'
  | 'left'
  | 'right'
  | 'superior'
  | 'inferior';

export type SpatialExplorationPreset =
  | 'full_body'
  | 'skeletal'
  | 'muscular'
  | 'cardiovascular'
  | 'nervous'
  | 'organs';

interface AnatomyViewControlsProps {
  onSelectCameraPreset: (preset: CameraViewPreset) => void;
  onResetCamera: () => void;
  onApplySpatialPreset: (preset: SpatialExplorationPreset) => void;
  dimSurrounding: boolean;
  onToggleDimSurrounding: () => void;
  onRestoreOriginalOpacity: () => void;
  onRestoreAllLayers: () => void;
  hasSelection: boolean;
}

const CAMERA_PRESETS: { id: CameraViewPreset; label: string }[] = [
  { id: 'front', label: 'Front' },
  { id: 'back', label: 'Back' },
  { id: 'left', label: 'Left' },
  { id: 'right', label: 'Right' },
  { id: 'superior', label: 'Superior' },
  { id: 'inferior', label: 'Inferior' },
];

const SPATIAL_PRESETS: { id: SpatialExplorationPreset; label: string }[] = [
  { id: 'full_body', label: 'Full Body' },
  { id: 'skeletal', label: 'Skeletal' },
  { id: 'muscular', label: 'Muscular' },
  { id: 'cardiovascular', label: 'Cardiovascular' },
  { id: 'nervous', label: 'Nervous' },
  { id: 'organs', label: 'Organs' },
];

export const AnatomyViewControls: React.FC<AnatomyViewControlsProps> = React.memo(
  ({
    onSelectCameraPreset,
    onResetCamera,
    onApplySpatialPreset,
    dimSurrounding,
    onToggleDimSurrounding,
    onRestoreOriginalOpacity,
    onRestoreAllLayers,
    hasSelection,
  }) => {
    const [open, setOpen] = useState(false);

    return (
      <div
        data-testid="anatomy-view-controls"
        className="pointer-events-auto relative"
      >
        <button
          type="button"
          data-testid="toggle-view-controls-btn"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
            open
              ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
              : 'border-[var(--border-default)] bg-[var(--bg-subtle)] text-[var(--text-primary)] hover:border-[var(--accent-border)]'
          }`}
        >
          <Camera className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
          <span>Views &amp; Depth</span>
          {open ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </button>

        {open && (
          <div
            data-testid="anatomy-view-controls-popover"
            className="absolute right-0 top-10 z-40 w-64 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-3 text-xs text-[var(--text-primary)] shadow-2xl space-y-3 sm:left-0 sm:right-auto"
          >
            {/* Camera View Presets */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                <span>Camera Views</span>
                <button
                  type="button"
                  data-testid="camera-reset-btn"
                  onClick={onResetCamera}
                  className="inline-flex items-center gap-1 text-[11px] font-medium normal-case text-[var(--accent-primary)] hover:underline"
                >
                  <RotateCcw className="h-3 w-3" /> Reset
                </button>
              </div>
              <div className="grid grid-cols-3 gap-1">
                {CAMERA_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    data-testid={`camera-preset-${p.id}`}
                    onClick={() => onSelectCameraPreset(p.id)}
                    className="min-h-[32px] rounded-md border border-[var(--border-default)] bg-[var(--bg-subtle)] py-1 text-xs font-medium text-[var(--text-primary)] transition hover:border-[var(--accent-border)]"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Spatial Exploration System Presets */}
            <div className="space-y-1.5 border-t border-[var(--border-default)] pt-2.5">
              <div className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                <Layers className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                <span>Exploration Presets</span>
              </div>
              <div className="grid grid-cols-2 gap-1">
                {SPATIAL_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    data-testid={`spatial-preset-${p.id}`}
                    onClick={() => onApplySpatialPreset(p.id)}
                    className="min-h-[32px] rounded-md border border-[var(--border-default)] bg-[var(--bg-subtle)] px-2 py-1 text-left text-xs text-[var(--text-primary)] transition hover:border-[var(--accent-border)]"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Depth & Layer Restoration */}
            <div className="space-y-1.5 border-t border-[var(--border-default)] pt-2.5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Depth &amp; Transparency
              </div>
              <button
                type="button"
                data-testid="toggle-dim-surrounding-btn"
                onClick={onToggleDimSurrounding}
                className={`flex w-full min-h-[34px] items-center justify-between rounded-md border px-2.5 py-1.5 text-xs font-medium transition ${
                  dimSurrounding
                    ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                    : 'border-[var(--border-default)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]'
                }`}
              >
                <span className="inline-flex items-center gap-1.5">
                  <Contrast className="h-3.5 w-3.5" />
                  Dim Surrounding{hasSelection ? '' : ' (on select)'}
                </span>
                <span className="text-[11px]">{dimSurrounding ? 'ON' : 'OFF'}</span>
              </button>

              <div className="grid grid-cols-2 gap-1">
                <button
                  type="button"
                  data-testid="restore-opacity-btn"
                  onClick={onRestoreOriginalOpacity}
                  className="min-h-[32px] rounded-md border border-[var(--border-default)] bg-[var(--bg-subtle)] py-1 text-[11px] text-[var(--text-secondary)] hover:border-[var(--accent-border)] hover:text-[var(--text-primary)]"
                >
                  Restore Opacity
                </button>
                <button
                  type="button"
                  data-testid="restore-all-layers-btn"
                  onClick={onRestoreAllLayers}
                  className="min-h-[32px] rounded-md border border-[var(--border-default)] bg-[var(--bg-subtle)] py-1 text-[11px] text-[var(--text-secondary)] hover:border-[var(--accent-border)] hover:text-[var(--text-primary)]"
                >
                  Restore Layers
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }
);

AnatomyViewControls.displayName = 'AnatomyViewControls';

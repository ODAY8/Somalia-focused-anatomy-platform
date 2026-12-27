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
          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
            open
              ? 'border-cyan-500/50 bg-cyan-500/15 text-cyan-200'
              : 'border-slate-700 bg-slate-900 text-slate-200 hover:border-cyan-500/50 hover:text-cyan-200'
          }`}
        >
          <Camera className="h-3 w-3" />
          <span>Views &amp; Depth</span>
          {open ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
        </button>

        {open && (
          <div
            data-testid="anatomy-view-controls-popover"
            className="absolute right-0 top-9 z-40 w-64 rounded-xl border border-slate-700/90 bg-slate-950/96 p-3 text-xs text-slate-100 shadow-2xl backdrop-blur-xl space-y-3 sm:left-0 sm:right-auto"
          >
            {/* Camera View Presets */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                <span>Camera Views</span>
                <button
                  type="button"
                  data-testid="camera-reset-btn"
                  onClick={onResetCamera}
                  className="inline-flex items-center gap-1 text-[10px] font-medium normal-case text-cyan-300 hover:underline"
                >
                  <RotateCcw className="h-2.5 w-2.5" /> Reset
                </button>
              </div>
              <div className="grid grid-cols-3 gap-1">
                {CAMERA_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    data-testid={`camera-preset-${p.id}`}
                    onClick={() => onSelectCameraPreset(p.id)}
                    className="rounded-md border border-slate-800 bg-slate-900 py-1 text-[11px] font-medium text-slate-200 transition hover:border-cyan-500/50 hover:text-cyan-200"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Spatial Exploration System Presets */}
            <div className="space-y-1.5 border-t border-slate-800 pt-2.5">
              <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                <Layers className="h-3 w-3 text-cyan-400" />
                <span>Exploration Presets</span>
              </div>
              <div className="grid grid-cols-2 gap-1">
                {SPATIAL_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    data-testid={`spatial-preset-${p.id}`}
                    onClick={() => onApplySpatialPreset(p.id)}
                    className="rounded-md border border-slate-800 bg-slate-900 px-2 py-1 text-left text-[11px] text-slate-200 transition hover:border-cyan-500/50 hover:text-cyan-200"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Depth & Layer Restoration */}
            <div className="space-y-1.5 border-t border-slate-800 pt-2.5">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Depth &amp; Transparency
              </div>
              <button
                type="button"
                data-testid="toggle-dim-surrounding-btn"
                onClick={onToggleDimSurrounding}
                className={`flex w-full items-center justify-between rounded-md border px-2.5 py-1.5 text-[11px] font-medium transition ${
                  dimSurrounding
                    ? 'border-cyan-500/50 bg-cyan-500/15 text-cyan-100'
                    : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700'
                }`}
              >
                <span className="inline-flex items-center gap-1.5">
                  <Contrast className="h-3 w-3" />
                  Dim Surrounding{hasSelection ? '' : ' (on select)'}
                </span>
                <span className="text-[10px]">{dimSurrounding ? 'ON' : 'OFF'}</span>
              </button>

              <div className="grid grid-cols-2 gap-1">
                <button
                  type="button"
                  data-testid="restore-opacity-btn"
                  onClick={onRestoreOriginalOpacity}
                  className="rounded-md border border-slate-800 bg-slate-900 py-1 text-[10px] text-slate-300 hover:border-cyan-500/40 hover:text-cyan-200"
                >
                  Restore Opacity
                </button>
                <button
                  type="button"
                  data-testid="restore-all-layers-btn"
                  onClick={onRestoreAllLayers}
                  className="rounded-md border border-slate-800 bg-slate-900 py-1 text-[10px] text-slate-300 hover:border-cyan-500/40 hover:text-cyan-200"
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

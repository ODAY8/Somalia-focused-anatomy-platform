import React, { useState } from 'react';
import {
  ArrowLeftRight,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Scissors,
} from 'lucide-react';
import {
  type AnatomicalPlane,
  type ClippingState,
  INITIAL_CLIPPING_STATE,
  PLANE_AXIS_SPEC,
} from '../utils/anatomyClipping';

interface AnatomySectionalControlsProps {
  clipping: ClippingState;
  onChangeClipping: (next: ClippingState) => void;
}

const PLANES: AnatomicalPlane[] = ['sagittal', 'coronal', 'transverse'];

export const AnatomySectionalControls: React.FC<AnatomySectionalControlsProps> = React.memo(
  ({ clipping, onChangeClipping }) => {
    const [open, setOpen] = useState(false);
    const activeSpec = PLANE_AXIS_SPEC[clipping.plane];

    return (
      <div
        data-testid="anatomy-sectional-controls"
        className="pointer-events-auto relative"
      >
        <button
          type="button"
          data-testid="toggle-sectional-controls-btn"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
            clipping.enabled || open
              ? 'border-cyan-500/50 bg-cyan-500/15 text-cyan-200'
              : 'border-slate-700 bg-slate-900 text-slate-200 hover:border-cyan-500/50 hover:text-cyan-200'
          }`}
        >
          <Scissors className="h-3 w-3" />
          <span>Sectional{clipping.enabled ? ` (${activeSpec.label})` : ''}</span>
          {open ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
        </button>

        {open && (
          <div
            data-testid="sectional-controls-popover"
            className="absolute right-0 top-9 z-40 w-64 rounded-xl border border-slate-700/90 bg-slate-950/96 p-3 text-xs text-slate-100 shadow-2xl backdrop-blur-xl space-y-3 sm:left-0 sm:right-auto"
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Anatomical Sectioning
              </span>
              <button
                type="button"
                data-testid="sectional-enable-toggle"
                onClick={() =>
                  onChangeClipping({ ...clipping, enabled: !clipping.enabled })
                }
                className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold transition ${
                  clipping.enabled
                    ? 'border-cyan-400/60 bg-cyan-500/20 text-cyan-100'
                    : 'border-slate-700 bg-slate-900 text-slate-400'
                }`}
              >
                {clipping.enabled ? 'Active' : 'Enable'}
              </button>
            </div>

            {/* Plane Selector */}
            <div className="grid grid-cols-3 gap-1">
              {PLANES.map((p) => (
                <button
                  key={p}
                  type="button"
                  data-testid={`section-plane-${p}`}
                  onClick={() =>
                    onChangeClipping({ ...clipping, plane: p, enabled: true })
                  }
                  className={`rounded-md border py-1 text-[11px] font-medium transition ${
                    clipping.plane === p
                      ? 'border-cyan-500/60 bg-cyan-500/20 text-cyan-100'
                      : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  {PLANE_AXIS_SPEC[p].label}
                </button>
              ))}
            </div>

            <div className="rounded-md border border-slate-800 bg-slate-900/60 px-2 py-1 text-[10px] text-slate-400">
              Axis {activeSpec.axisName}: {activeSpec.anatomicalOrientation}
            </div>

            {/* Position Slider */}
            <label className="block space-y-1">
              <div className="flex items-center justify-between text-[10px] text-slate-400">
                <span>Section Position</span>
                <span className="font-mono text-slate-200">
                  {Math.round(clipping.position * 100)}%
                </span>
              </div>
              <input
                type="range"
                data-testid="section-position-slider"
                min={0.05}
                max={0.95}
                step={0.01}
                value={clipping.position}
                onChange={(e) =>
                  onChangeClipping({
                    ...clipping,
                    enabled: true,
                    position: parseFloat(e.target.value),
                  })
                }
                className="w-full accent-cyan-400"
              />
            </label>

            {/* Reverse Direction & Reset */}
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                data-testid="section-reverse-btn"
                onClick={() =>
                  onChangeClipping({
                    ...clipping,
                    enabled: true,
                    reversed: !clipping.reversed,
                  })
                }
                className={`inline-flex items-center justify-center gap-1 rounded-md border py-1 text-[10px] font-medium transition ${
                  clipping.reversed
                    ? 'border-cyan-500/50 bg-cyan-500/15 text-cyan-200'
                    : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700'
                }`}
              >
                <ArrowLeftRight className="h-3 w-3" />
                Reverse
              </button>
              <button
                type="button"
                data-testid="section-reset-btn"
                onClick={() => onChangeClipping(INITIAL_CLIPPING_STATE)}
                className="inline-flex items-center justify-center gap-1 rounded-md border border-slate-800 bg-slate-900 py-1 text-[10px] font-medium text-slate-300 hover:border-cyan-500/40 hover:text-cyan-200"
              >
                <RotateCcw className="h-3 w-3" />
                Reset
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }
);

AnatomySectionalControls.displayName = 'AnatomySectionalControls';

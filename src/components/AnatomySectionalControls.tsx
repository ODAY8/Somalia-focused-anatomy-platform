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
          className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
            clipping.enabled || open
              ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
              : 'border-[var(--border-default)] bg-[var(--bg-subtle)] text-[var(--text-primary)] hover:border-[var(--accent-border)]'
          }`}
        >
          <Scissors className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
          <span>Sectional{clipping.enabled ? ` (${activeSpec.label})` : ''}</span>
          {open ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </button>

        {open && (
          <div
            data-testid="sectional-controls-popover"
            className="absolute right-0 top-10 z-40 w-64 rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-3 text-xs text-[var(--text-primary)] shadow-2xl space-y-3 sm:left-0 sm:right-auto"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Anatomical Sectioning
              </span>
              <button
                type="button"
                data-testid="sectional-enable-toggle"
                onClick={() =>
                  onChangeClipping({ ...clipping, enabled: !clipping.enabled })
                }
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition ${
                  clipping.enabled
                    ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                    : 'border-[var(--border-default)] bg-[var(--bg-subtle)] text-[var(--text-muted)]'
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
                  className={`min-h-[32px] rounded-md border py-1 text-xs font-medium transition ${
                    clipping.plane === p
                      ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                      : 'border-[var(--border-default)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]'
                  }`}
                >
                  {PLANE_AXIS_SPEC[p].label}
                </button>
              ))}
            </div>

            <div className="rounded-md border border-[var(--border-default)] bg-[var(--bg-subtle)] px-2 py-1 text-[11px] text-[var(--text-muted)]">
              Axis {activeSpec.axisName}: {activeSpec.anatomicalOrientation}
            </div>

            {/* Position Slider */}
            <label className="block space-y-1">
              <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                <span>Section Position</span>
                <span className="font-mono text-[var(--text-primary)]">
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
                className="clinical-slider w-full"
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
                className={`inline-flex min-h-[32px] items-center justify-center gap-1 rounded-md border py-1 text-[11px] font-medium transition ${
                  clipping.reversed
                    ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                    : 'border-[var(--border-default)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]'
                }`}
              >
                <ArrowLeftRight className="h-3.5 w-3.5" />
                Reverse
              </button>
              <button
                type="button"
                data-testid="section-reset-btn"
                onClick={() => onChangeClipping(INITIAL_CLIPPING_STATE)}
                className="inline-flex min-h-[32px] items-center justify-center gap-1 rounded-md border border-[var(--border-default)] bg-[var(--bg-subtle)] py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:border-[var(--accent-border)] hover:text-[var(--text-primary)]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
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

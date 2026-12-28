import React from 'react';
import { SYSTEM_MAP, SystemKey } from '../types/anatomy';

export interface ProjectedCalloutPoint {
  x: number;
  y: number;
  visible: boolean;
  viewportWidth: number;
  viewportHeight: number;
}

interface AnatomyCalloutLayerProps {
  /** Only the single currently selected structure receives a callout (never neighbours). */
  selectedId: string | null;
  displayName: string;
  system: SystemKey | null;
  visible: boolean;
  projected: ProjectedCalloutPoint | null;
}

/**
 * Renders a single clinical callout label + thin elbow pointer line + anchor dot
 * connected to the exact projected world-space position of the selected 3D mesh.
 *
 * Strictly pointer-events-none so it never intercepts 3D raycasting or OrbitControls.
 * Driven purely by demand-based projection callbacks (zero continuous rAF loop).
 */
export const AnatomyCalloutLayer: React.FC<AnatomyCalloutLayerProps> = React.memo(
  ({ selectedId, displayName, system, visible, projected }) => {
    if (!selectedId || !visible || !projected || !projected.visible) {
      return null;
    }

    const { x: ax, y: ay, viewportWidth: vw, viewportHeight: vh } = projected;
    if (vw <= 0 || vh <= 0) return null;

    const isMobile = vw < 640;
    const labelMaxWidth = isMobile ? 170 : 240;
    const horizontalOffset = isMobile ? 54 : 112;
    const verticalLift = isMobile ? -26 : -34;

    // Place callout toward the side with more horizontal room so it avoids covering the anatomy
    const placeRight = ax < vw * 0.54;
    const rawElbowX = placeRight ? ax + horizontalOffset * 0.45 : ax - horizontalOffset * 0.45;
    const rawLabelX = placeRight ? ax + horizontalOffset : ax - horizontalOffset;

    const padX = isMobile ? 12 : 20;
    const padTop = isMobile ? 64 : 68;
    const padBottom = isMobile ? 120 : 88;

    const labelY = Math.max(padTop, Math.min(vh - padBottom, ay + verticalLift));
    const elbowX = Math.max(padX + 16, Math.min(vw - padX - 16, rawElbowX));
    const labelAnchorX = placeRight
      ? Math.min(vw - labelMaxWidth - padX, Math.max(elbowX + 12, rawLabelX))
      : Math.max(labelMaxWidth + padX, Math.min(elbowX - 12, rawLabelX));

    const accentColor = system ? SYSTEM_MAP[system].color : '#22d3ee';
    const systemLabel = system ? SYSTEM_MAP[system].shortLabel : null;

    return (
      <div
        className="pointer-events-none absolute inset-0 z-20 overflow-hidden select-none"
        data-testid="anatomy-callout-layer"
        data-selected-id={selectedId}
        aria-live="polite"
      >
        {/* Thin clinical pointer line + small anchor marker */}
        <svg
          className="h-full w-full"
          width={vw}
          height={vh}
          viewBox={`0 0 ${vw} ${vh}`}
          aria-hidden="true"
        >
          {/* Subtle dark contrast backing for legibility over bright bones */}
          <polyline
            points={`${ax},${ay} ${elbowX},${labelY} ${labelAnchorX},${labelY}`}
            fill="none"
            stroke="rgba(2, 6, 23, 0.78)"
            strokeWidth={3.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <polyline
            points={`${ax},${ay} ${elbowX},${labelY} ${labelAnchorX},${labelY}`}
            fill="none"
            stroke="#38bdf8"
            strokeWidth={1.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Anchor halo & core marker on the selected 3D structure */}
          <circle
            cx={ax}
            cy={ay}
            r={6.5}
            fill="rgba(34, 211, 238, 0.22)"
            stroke="#22d3ee"
            strokeWidth={1.25}
          />
          <circle cx={ax} cy={ay} r={2.8} fill="#f8fafc" />
        </svg>

        {/* Single High-Contrast Anatomical Label */}
        <div
          data-testid="anatomy-callout-label"
          style={{
            left: placeRight ? `${labelAnchorX}px` : undefined,
            right: placeRight ? undefined : `${vw - labelAnchorX}px`,
            top: `${labelY}px`,
            maxWidth: `${labelMaxWidth}px`,
            transform: 'translateY(-50%)',
          }}
          className="absolute rounded-lg border border-[var(--accent-border)] bg-[var(--bg-surface)]/95 px-3 py-1.5 shadow-xl backdrop-blur-md"
        >
          <div className="flex items-center gap-2">
            <span
              className="h-2 w-2 shrink-0 rounded-full"
              style={{ backgroundColor: accentColor }}
            />
            <span className="truncate text-xs font-semibold tracking-tight text-[var(--text-primary)] sm:text-[13px]">
              {displayName}
            </span>
          </div>
          {systemLabel && (
            <div className="mt-0.5 pl-4 text-[10px] font-medium uppercase tracking-wider text-[var(--accent-primary)]">
              {systemLabel}
            </div>
          )}
        </div>
      </div>
    );
  }
);

AnatomyCalloutLayer.displayName = 'AnatomyCalloutLayer';

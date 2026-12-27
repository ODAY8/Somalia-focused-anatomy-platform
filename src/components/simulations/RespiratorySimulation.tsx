import React from 'react';
import { SimulationControlShell, type SharedSimulationProps } from './SimulationControlShell';

export const RespiratorySimulation: React.FC<SharedSimulationProps> = React.memo((props) => {
  const phase = props.playback.parameters['breathing_phase'] ?? 1; // 1=Inspiration, 0=Expiration
  const isInspiration = phase === 1;

  return (
    <SimulationControlShell {...props}>
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold text-cyan-200">
            Thoracic Volume &amp; Diaphragm Mechanics
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              data-testid="resp-phase-inspiration"
              onClick={() => props.onUpdateParameter('breathing_phase', 1)}
              className={`rounded border px-2 py-0.5 text-[10px] ${
                isInspiration
                  ? 'border-cyan-400/60 bg-cyan-500/20 text-cyan-100'
                  : 'border-slate-700 bg-slate-900 text-slate-400'
              }`}
            >
              Inspiration
            </button>
            <button
              type="button"
              data-testid="resp-phase-expiration"
              onClick={() => props.onUpdateParameter('breathing_phase', 0)}
              className={`rounded border px-2 py-0.5 text-[10px] ${
                !isInspiration
                  ? 'border-amber-400/60 bg-amber-500/20 text-amber-100'
                  : 'border-slate-700 bg-slate-900 text-slate-400'
              }`}
            >
              Expiration
            </button>
          </div>
        </div>

        <svg viewBox="0 0 260 150" className="w-full h-36 rounded bg-slate-900/80 border border-slate-800">
          {/* Trachea */}
          <rect x="124" y="10" width="12" height="34" rx="3" fill="#475569" stroke="#94a3b8" />
          <text x="142" y="24" fill="#94a3b8" fontSize="8">
            {isInspiration ? 'Air In ↓ (Trachea)' : 'Air Out ↑ (Trachea)'}
          </text>

          {/* Left & Right Lungs */}
          <ellipse
            cx="96" cy="76"
            rx={isInspiration ? 34 : 26}
            ry={isInspiration ? 36 : 28}
            fill={isInspiration ? '#0e7490' : '#1e293b'}
            stroke="#38bdf8" strokeWidth="1.5"
          />
          <ellipse
            cx="164" cy="76"
            rx={isInspiration ? 34 : 26}
            ry={isInspiration ? 36 : 28}
            fill={isInspiration ? '#0e7490' : '#1e293b'}
            stroke="#38bdf8" strokeWidth="1.5"
          />
          <text x="96" y="79" textAnchor="middle" fill="#e0f2fe" fontSize="8.5">R Lung</text>
          <text x="164" y="79" textAnchor="middle" fill="#e0f2fe" fontSize="8.5">L Lung</text>

          {/* Diaphragm */}
          <path
            d={isInspiration ? 'M 54 128 Q 130 122 206 128' : 'M 54 126 Q 130 100 206 126'}
            fill="none"
            stroke="#f59e0b"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <text x="130" y="143" textAnchor="middle" fill="#fcd34d" fontSize="8">
            {isInspiration
              ? 'Diaphragm Contracts (Flattens) · Thoracic Volume ↑ · Pressure ↓'
              : 'Diaphragm Relaxes (Domes Up) · Thoracic Volume ↓ · Pressure ↑'}
          </text>
        </svg>
      </div>
    </SimulationControlShell>
  );
});

RespiratorySimulation.displayName = 'RespiratorySimulation';

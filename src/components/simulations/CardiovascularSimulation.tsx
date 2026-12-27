import React from 'react';
import { SimulationControlShell, type SharedSimulationProps } from './SimulationControlShell';

export const CardiovascularSimulation: React.FC<SharedSimulationProps> = React.memo((props) => {
  const mode = props.playback.parameters['circuit_mode'] ?? 0; // 0=Full, 1=Pulmonary, 2=Systemic
  const hl = props.currentStep.schematicHighlightKey;
  const showPulm = mode === 0 || mode === 1;
  const showSys = mode === 0 || mode === 2;

  return (
    <SimulationControlShell {...props}>
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <span className="text-[11px] font-semibold text-cyan-200">
            Pulmonary &amp; Systemic Circulation Pathway
          </span>
          <div className="flex items-center gap-1">
            {[
              { id: 0, label: 'Full' },
              { id: 1, label: 'Pulmonary' },
              { id: 2, label: 'Systemic' },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                data-testid={`cv-circuit-mode-${m.label.toLowerCase()}`}
                onClick={() => props.onUpdateParameter('circuit_mode', m.id)}
                className={`rounded border px-1.5 py-0.5 text-[10px] ${
                  mode === m.id
                    ? 'border-cyan-400/60 bg-cyan-500/20 text-cyan-100'
                    : 'border-slate-700 bg-slate-900 text-slate-400'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        <svg viewBox="0 0 280 155" className="w-full h-36 rounded bg-slate-900/80 border border-slate-800">
          {/* Lungs (Top) */}
          <rect
            x="95" y="8" width="90" height="26" rx="6"
            fill={hl === 'pulmonary_circuit' ? '#0e7490' : '#1e293b'}
            stroke={showPulm ? '#38bdf8' : '#334155'} strokeWidth="1.5"
          />
          <text x="140" y="24" textAnchor="middle" fill="#e2e8f0" fontSize="9">Pulmonary Circuit (Lungs)</text>

          {/* Right Heart (Deoxygenated - Blue) */}
          <rect
            x="38" y="54" width="84" height="28" rx="5"
            fill={hl === 'right_atrium' ? '#1d4ed8' : '#1e293b'}
            stroke="#60a5fa" strokeWidth="1.5"
          />
          <text x="80" y="71" textAnchor="middle" fill="#dbeafe" fontSize="8.5">Right Atrium</text>

          <rect
            x="38" y="92" width="84" height="28" rx="5"
            fill={hl === 'right_ventricle' ? '#1d4ed8' : '#1e293b'}
            stroke="#60a5fa" strokeWidth="1.5"
          />
          <text x="80" y="109" textAnchor="middle" fill="#dbeafe" fontSize="8.5">Right Ventricle</text>
          <text x="80" y="89" textAnchor="middle" fill="#93c5fd" fontSize="7">Tricuspid Valve ↓</text>

          {/* Left Heart (Oxygenated - Red) */}
          <rect
            x="158" y="54" width="84" height="28" rx="5"
            fill={hl === 'left_heart' ? '#b91c1c' : '#1e293b'}
            stroke="#f87171" strokeWidth="1.5"
          />
          <text x="200" y="71" textAnchor="middle" fill="#fee2e2" fontSize="8.5">Left Atrium</text>

          <rect
            x="158" y="92" width="84" height="28" rx="5"
            fill={hl === 'left_heart' || hl === 'systemic_circuit' ? '#b91c1c' : '#1e293b'}
            stroke="#f87171" strokeWidth="1.5"
          />
          <text x="200" y="109" textAnchor="middle" fill="#fee2e2" fontSize="8.5">Left Ventricle</text>
          <text x="200" y="89" textAnchor="middle" fill="#fca5a5" fontSize="7">Mitral Valve ↓</text>

          {/* Systemic Tissues (Bottom) */}
          <rect
            x="88" y="128" width="104" height="22" rx="6"
            fill={hl === 'systemic_circuit' ? '#991b1b' : '#1e293b'}
            stroke={showSys ? '#f87171' : '#334155'} strokeWidth="1.5"
          />
          <text x="140" y="142" textAnchor="middle" fill="#e2e8f0" fontSize="8.5">Systemic Circulation (Aorta)</text>

          {/* Directional Arrows */}
          {showPulm && (
            <>
              <path d="M 80 54 L 80 22 L 95 22" fill="none" stroke="#60a5fa" strokeWidth="1.5" strokeDasharray="3 2" />
              <path d="M 185 22 L 200 22 L 200 54" fill="none" stroke="#f87171" strokeWidth="1.5" />
            </>
          )}
          {showSys && (
            <>
              <path d="M 200 120 L 200 139 L 192 139" fill="none" stroke="#f87171" strokeWidth="1.5" />
              <path d="M 88 139 L 22 139 L 22 68 L 38 68" fill="none" stroke="#60a5fa" strokeWidth="1.5" strokeDasharray="3 2" />
            </>
          )}
        </svg>
      </div>
    </SimulationControlShell>
  );
});

CardiovascularSimulation.displayName = 'CardiovascularSimulation';

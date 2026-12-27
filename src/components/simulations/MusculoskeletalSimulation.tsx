import React from 'react';
import { SimulationControlShell, type SharedSimulationProps } from './SimulationControlShell';

export const MusculoskeletalSimulation: React.FC<SharedSimulationProps> = React.memo((props) => {
  const flexionPct = props.playback.parameters['elbow_flexion_pct'] ?? 0;
  const angleDeg = 165 - Math.round((flexionPct / 100) * 105); // 165° extended -> 60° flexed (illustrative)
  const rad = (angleDeg * Math.PI) / 180;
  const elbowX = 120;
  const elbowY = 120;
  const forearmLen = 82;
  const wristX = elbowX + Math.cos(rad) * forearmLen;
  const wristY = elbowY - Math.sin(rad) * forearmLen;

  const bicepsContracting = flexionPct >= 30 || props.currentStep.schematicHighlightKey === 'flexion';
  const tricepsContracting = flexionPct <= 10 && props.currentStep.schematicHighlightKey === 'extension';

  return (
    <SimulationControlShell {...props}>
      <div className="space-y-2.5">
        <div className="flex items-center justify-between text-[11px]">
          <span className="font-semibold text-cyan-200">Elbow Flexion &amp; Antagonistic Muscles</span>
          <span className="text-[10px] text-slate-400">
            {flexionPct >= 30 ? 'Biceps Contracting · Triceps Relaxed' : 'Biceps Relaxed · Extended'}
          </span>
        </div>

        <svg viewBox="0 0 260 155" className="w-full h-36 rounded bg-slate-900/80 border border-slate-800">
          {/* Shoulder & Humerus */}
          <circle cx="120" cy="30" r="8" fill="#475569" stroke="#94a3b8" strokeWidth="1.5" />
          <text x="134" y="33" fill="#94a3b8" fontSize="8">Shoulder (Scapula)</text>
          <line x1="120" y1="30" x2={elbowX} y2={elbowY} stroke="#e2e8f0" strokeWidth="7" strokeLinecap="round" />

          {/* Biceps Brachii (Anterior) */}
          <path
            d={`M 116 36 Q ${bicepsContracting ? 92 : 102} 76 ${(elbowX + wristX) / 2 - 4} ${(elbowY + wristY) / 2}`}
            fill="none"
            stroke={bicepsContracting ? '#ef4444' : '#f87171'}
            strokeWidth={bicepsContracting ? '9' : '5'}
            strokeLinecap="round"
          />
          <text x="16" y="74" fill={bicepsContracting ? '#fca5a5' : '#94a3b8'} fontSize="8">
            Biceps ({bicepsContracting ? 'Shortening' : 'Relaxed'})
          </text>

          {/* Triceps Brachii (Posterior) */}
          <path
            d={`M 125 38 Q ${tricepsContracting ? 150 : 140} 78 126 122`}
            fill="none"
            stroke={tricepsContracting ? '#ef4444' : '#64748b'}
            strokeWidth={tricepsContracting ? '8' : '4.5'}
            strokeLinecap="round"
          />
          <text x="150" y="76" fill={tricepsContracting ? '#fca5a5' : '#94a3b8'} fontSize="8">
            Triceps ({tricepsContracting ? 'Contracting' : 'Relaxed'})
          </text>

          {/* Forearm (Radius & Ulna) */}
          <line x1={elbowX} y1={elbowY} x2={wristX} y2={wristY} stroke="#cbd5e1" strokeWidth="6" strokeLinecap="round" />
          <circle cx={elbowX} cy={elbowY} r="6" fill="#22d3ee" />
          <text x="128" y="136" fill="#67e8f9" fontSize="8">Elbow Joint</text>
        </svg>

        <div className="space-y-1">
          <div className="flex items-center justify-between text-[10px]">
            <label htmlFor="msk-flexion-slider" className="text-slate-300 font-medium">
              Illustrative Elbow Flexion Control: {flexionPct}%
            </label>
            <span className="text-slate-500">Qualitative only</span>
          </div>
          <input
            id="msk-flexion-slider"
            data-testid="msk-flexion-slider"
            type="range"
            min={0}
            max={100}
            step={10}
            value={flexionPct}
            onChange={(e) => props.onUpdateParameter('elbow_flexion_pct', Number(e.target.value))}
            className="w-full h-1.5 accent-cyan-400"
          />
        </div>
      </div>
    </SimulationControlShell>
  );
});

MusculoskeletalSimulation.displayName = 'MusculoskeletalSimulation';

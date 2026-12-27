import React from 'react';
import { SimulationControlShell, type SharedSimulationProps } from './SimulationControlShell';

export const DigestiveSimulation: React.FC<SharedSimulationProps> = React.memo((props) => {
  const hl = props.currentStep.schematicHighlightKey;

  const stages = [
    { key: 'mouth_esophagus', label: 'Mouth & Oesophagus', proc: 'Mechanical & Peristalsis' },
    { key: 'stomach', label: 'Stomach', proc: 'Churning & Acid' },
    { key: 'small_intestine', label: 'Small Intestine + Liver/Pancreas', proc: 'Chemical & Nutrient Absorption' },
    { key: 'large_intestine', label: 'Large Intestine', proc: 'Water Absorption' },
  ];

  return (
    <SimulationControlShell {...props}>
      <div className="space-y-2">
        <div className="text-[11px] font-semibold text-cyan-200">
          Digestive Tract Progression &amp; Absorption
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {stages.map((st, idx) => {
            const active = hl === st.key;
            return (
              <div
                key={st.key}
                className={`rounded-md border p-2 text-[10px] transition ${
                  active
                    ? 'border-cyan-400/70 bg-cyan-500/20 text-cyan-100'
                    : 'border-slate-800 bg-slate-900/70 text-slate-400'
                }`}
              >
                <div className="font-semibold">
                  {idx + 1}. {st.label}
                </div>
                <div className="text-[9px] opacity-85 mt-0.5">{st.proc}</div>
              </div>
            );
          })}
        </div>
      </div>
    </SimulationControlShell>
  );
});

DigestiveSimulation.displayName = 'DigestiveSimulation';

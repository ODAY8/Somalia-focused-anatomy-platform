import React from 'react';
import { SimulationControlShell, type SharedSimulationProps } from './SimulationControlShell';

export const UrinarySimulation: React.FC<SharedSimulationProps> = React.memo((props) => {
  const hl = props.currentStep.schematicHighlightKey;

  const nodes = [
    { key: 'filtration', title: '1. Filtration', sub: 'Glomerulus → Bowman\'s Capsule' },
    { key: 'reabsorption', title: '2. Reabsorption', sub: 'Renal Tubules & Loop of Henle' },
    { key: 'secretion', title: '3. Secretion', sub: 'Distal Tubule → Collecting Duct' },
    { key: 'transport_storage', title: '4. Urine Transport', sub: 'Kidney → Ureter → Bladder' },
  ];

  return (
    <SimulationControlShell {...props}>
      <div className="space-y-2">
        <div className="text-[11px] font-semibold text-cyan-200">
          Simplified Nephron &amp; Urine Formation Pathway
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {nodes.map((n) => {
            const active = hl === n.key;
            return (
              <div
                key={n.key}
                className={`rounded-md border p-2 text-[10px] transition ${
                  active
                    ? 'border-cyan-400/70 bg-cyan-500/20 text-cyan-100'
                    : 'border-slate-800 bg-slate-900/70 text-slate-400'
                }`}
              >
                <div className="font-semibold">{n.title}</div>
                <div className="text-[9px] opacity-85 mt-0.5">{n.sub}</div>
              </div>
            );
          })}
        </div>
      </div>
    </SimulationControlShell>
  );
});

UrinarySimulation.displayName = 'UrinarySimulation';

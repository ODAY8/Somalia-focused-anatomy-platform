import React from 'react';
import { SimulationControlShell, type SharedSimulationProps } from './SimulationControlShell';

export const NervousSystemSimulation: React.FC<SharedSimulationProps> = React.memo((props) => {
  const viewMode = props.playback.parameters['pathway_view'] ?? 0; // 0=Neuron, 1=Reflex Arc
  const hl = props.currentStep.schematicHighlightKey;

  return (
    <SimulationControlShell {...props}>
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold text-cyan-200">
            {viewMode === 0 ? 'Simplified Neuron & Myelin Propagation' : 'Basic Spinal Reflex Arc'}
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              data-testid="nerv-mode-neuron"
              onClick={() => props.onUpdateParameter('pathway_view', 0)}
              className={`rounded border px-1.5 py-0.5 text-[10px] ${
                viewMode === 0
                  ? 'border-cyan-400/60 bg-cyan-500/20 text-cyan-100'
                  : 'border-slate-700 bg-slate-900 text-slate-400'
              }`}
            >
              Neuron
            </button>
            <button
              type="button"
              data-testid="nerv-mode-reflex"
              onClick={() => props.onUpdateParameter('pathway_view', 1)}
              className={`rounded border px-1.5 py-0.5 text-[10px] ${
                viewMode === 1
                  ? 'border-cyan-400/60 bg-cyan-500/20 text-cyan-100'
                  : 'border-slate-700 bg-slate-900 text-slate-400'
              }`}
            >
              Reflex Arc
            </button>
          </div>
        </div>

        {viewMode === 0 ? (
          <svg viewBox="0 0 280 120" className="w-full h-32 rounded bg-slate-900/80 border border-slate-800">
            {/* Dendrites & Soma */}
            <path d="M 16 40 L 38 56 M 14 60 L 38 60 M 18 80 L 38 64" stroke="#94a3b8" strokeWidth="2" />
            <circle
              cx="52" cy="60" r="16"
              fill={hl === 'dendrites_soma' ? '#0e7490' : '#1e293b'}
              stroke="#38bdf8" strokeWidth="1.5"
            />
            <text x="52" y="63" textAnchor="middle" fill="#e0f2fe" fontSize="7.5">Soma</text>
            <text x="20" y="96" fill="#94a3b8" fontSize="7">Dendrites</text>

            {/* Axon + Myelin Segments */}
            <line x1="68" y1="60" x2="225" y2="60" stroke="#facc15" strokeWidth="3" />
            {[84, 124, 164].map((x) => (
              <rect
                key={x} x={x} y="51" width="28" height="18" rx="6"
                fill={hl === 'axon_myelin' ? '#b45309' : '#334155'}
                stroke="#f59e0b" strokeWidth="1.2"
              />
            ))}
            <text x="142" y="86" textAnchor="middle" fill="#fcd34d" fontSize="7.5">
              Myelinated Axon → (Simplified Impulse)
            </text>

            {/* Axon Terminals */}
            <path d="M 225 60 L 252 44 M 225 60 L 256 60 M 225 60 L 252 76" stroke="#38bdf8" strokeWidth="2" />
            <circle cx="255" cy="60" r="5" fill={hl === 'terminals_spinal' ? '#22d3ee' : '#475569'} />
            <text x="242" y="96" textAnchor="middle" fill="#94a3b8" fontSize="7">Terminals</text>
          </svg>
        ) : (
          <svg viewBox="0 0 280 120" className="w-full h-32 rounded bg-slate-900/80 border border-slate-800">
            {[
              { x: 10, label: 'Receptor', active: hl === 'dendrites_soma' },
              { x: 64, label: 'Sensory', active: hl === 'axon_myelin' },
              { x: 118, label: 'Spinal Cord', active: hl === 'terminals_spinal' },
              { x: 174, label: 'Motor Nerve', active: hl === 'reflex_effector' },
              { x: 228, label: 'Effector', active: hl === 'reflex_effector' },
            ].map((node, i) => (
              <g key={node.label}>
                <rect
                  x={node.x} y="42" width="46" height="32" rx="5"
                  fill={node.active ? '#0e7490' : '#1e293b'}
                  stroke={node.active ? '#22d3ee' : '#475569'} strokeWidth="1.4"
                />
                <text x={node.x + 23} y="61" textAnchor="middle" fill="#e2e8f0" fontSize="7">
                  {node.label}
                </text>
                {i < 4 && <line x1={node.x + 46} y1="58" x2={node.x + 54} y2="58" stroke="#facc15" strokeWidth="1.5" />}
              </g>
            ))}
            <text x="140" y="100" textAnchor="middle" fill="#94a3b8" fontSize="7.5">
              Posterior Horn (Afferent) → Anterior Horn (Efferent) · Conceptual Only
            </text>
          </svg>
        )}
      </div>
    </SimulationControlShell>
  );
});

NervousSystemSimulation.displayName = 'NervousSystemSimulation';

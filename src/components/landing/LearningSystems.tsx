import React from 'react';
import { ArrowRight } from 'lucide-react';
import type { AppRouteKey } from '../../utils/appRouter';

export interface LearningSystemsProps {
  onNavigate: (route: Exclude<AppRouteKey, 'not_found'>) => void;
}

interface SystemCard {
  name: string;
  tag: string;
  detail: string;
  dotColor: string;
}

const BODY_SYSTEMS: SystemCard[] = [
  {
    name: 'Skeletal System',
    tag: 'Male & Female Pelvis/Sacrum',
    detail:
      'Inspect cranial, axial, and appendicular bones with dedicated anatomical male and female skeletal geometry.',
    dotColor: '#e2e8f0',
  },
  {
    name: 'Muscular System',
    tag: '659 Male Structures Mapped',
    detail:
      'Explore muscles, muscle heads, tendons, aponeuroses, fasciae, tendon sheaths, and bursae with independent category toggles.',
    dotColor: '#ef4444',
  },
  {
    name: 'Internal Organs',
    tag: 'Thoracic, Abdominal & Pelvic',
    detail:
      'Study cardiopulmonary, digestive, renal, and reproductive organ systems in spatial context.',
    dotColor: '#f59e0b',
  },
  {
    name: 'Cardiovascular Vessels',
    tag: 'Arterial & Venous Networks',
    detail:
      'Trace major systemic and regional vessels alongside surrounding muscular and skeletal landmarks.',
    dotColor: '#3b82f6',
  },
  {
    name: 'Nervous System',
    tag: 'Central & Peripheral Pathways',
    detail:
      'Examine brain, spinal, and peripheral nerve distributions integrated with multi-system overlays.',
    dotColor: '#eab308',
  },
  {
    name: 'Surface Anatomy (Skin)',
    tag: 'Regional Landmarks',
    detail:
      'Toggle surface opacity to correlate external body landmarks directly with underlying internal structures.',
    dotColor: '#f4a28c',
  },
];

export const LearningSystems: React.FC<LearningSystemsProps> = ({ onNavigate }) => {
  return (
    <section
      id="systems"
      aria-labelledby="systems-heading"
      data-testid="landing-systems"
      className="border-b border-[var(--border-default)] bg-[var(--bg-app)] py-16 sm:py-20"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-[var(--accent-primary)]">
              Anatomical Coverage
            </p>
            <h2
              id="systems-heading"
              className="mt-2 text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl"
            >
              Six Integrated Human Body Systems
            </h2>
            <p className="mt-3 text-sm text-[var(--text-secondary)] leading-relaxed">
              Layer systems independently, adjust opacity from 0% to 100%, or isolate a single
              structure to study its spatial relationships.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('anatomy_lab')}
            className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 self-start rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] transition hover:border-[var(--accent-border)]"
          >
            Inspect All Systems
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {BODY_SYSTEMS.map((sys) => (
            <div
              key={sys.name}
              className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-5 space-y-2.5 transition hover:border-[var(--accent-border)]"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span
                    className="h-3 w-3 rounded-full shrink-0 border border-white/20"
                    style={{ backgroundColor: sys.dotColor }}
                    aria-hidden="true"
                  />
                  <h3 className="text-sm font-semibold text-[var(--text-primary)]">{sys.name}</h3>
                </div>
                <span className="rounded-full border border-[var(--border-default)] bg-[var(--bg-subtle)] px-2.5 py-0.5 text-[10px] font-medium text-[var(--text-muted)]">
                  {sys.tag}
                </span>
              </div>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{sys.detail}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

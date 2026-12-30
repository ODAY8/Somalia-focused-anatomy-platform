import React from 'react';
import { BookMarked, Globe2, Lock, ShieldAlert } from 'lucide-react';

const PILLARS = [
  {
    title: 'Accessible Medical Education',
    description:
      'Designed for medical and health-sciences students who need a dependable, browser-based 3D anatomy companion that works across desktop, tablet, and mobile devices.',
    icon: <Globe2 className="h-5 w-5" aria-hidden="true" />,
  },
  {
    title: 'Transparent Terminology Governance',
    description:
      'Anatomical metadata separates source terminology, educational review status, and ongoing Somali medical terminology research — never presenting unreviewed translations as approved.',
    icon: <BookMarked className="h-5 w-5" aria-hidden="true" />,
  },
  {
    title: 'Privacy & Account Isolation',
    description:
      'Student accounts use row-level database security and local-first IndexedDB storage so personal study progress stays private and isolated per account.',
    icon: <Lock className="h-5 w-5" aria-hidden="true" />,
  },
  {
    title: 'Educational Scope Transparency',
    description:
      'Somali Anatomy is an educational anatomy and physiology learning platform. Simulations, cases, and assessments are strictly for study — not clinical diagnosis or medical advice.',
    icon: <ShieldAlert className="h-5 w-5" aria-hidden="true" />,
  },
] as const;

export const TrustAndMission: React.FC = () => {
  return (
    <section
      id="mission"
      aria-labelledby="mission-heading"
      data-testid="landing-mission"
      className="border-b border-[var(--border-default)] bg-[var(--bg-app)] py-16 sm:py-20"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-[var(--accent-primary)]">
            Mission &amp; Academic Integrity
          </p>
          <h2
            id="mission-heading"
            className="mt-2 text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl"
          >
            Built With Clinical Restraint and Honest Engineering
          </h2>
          <p className="mt-3 text-sm text-[var(--text-secondary)] leading-relaxed">
            Every anatomical model, explanation, and terminology status in Somali Anatomy is
            documented transparently so learners and educators can trust what is verified and what
            remains under review.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2">
          {PILLARS.map((pillar) => (
            <div
              key={pillar.title}
              className="flex items-start gap-4 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-5"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-primary)]">
                {pillar.icon}
              </div>
              <div className="space-y-1.5">
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">{pillar.title}</h3>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  {pillar.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

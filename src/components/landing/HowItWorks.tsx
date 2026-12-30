import React from 'react';
import { BookOpenCheck, Compass, Laptop } from 'lucide-react';

interface StepItem {
  step: string;
  title: string;
  description: string;
  icon: React.ReactNode;
}

const WORKFLOW_STEPS: StepItem[] = [
  {
    step: '01',
    title: 'Explore & Isolate in 3D',
    description:
      'Launch the Male or Female 3D atlas, toggle individual body systems, apply sectional planes, and click any structure to inspect its exact anatomy.',
    icon: <Compass className="h-5 w-5" aria-hidden="true" />,
  },
  {
    step: '02',
    title: 'Study Explanations & Practice',
    description:
      'Review structured explanations, explore anatomical relationships, step through guided dissection regions, and test recall with 3D identification exams.',
    icon: <BookOpenCheck className="h-5 w-5" aria-hidden="true" />,
  },
  {
    step: '03',
    title: 'Track Progress Offline & Online',
    description:
      'Your study history saves automatically on your device for offline continuity — and syncs securely across devices whenever you sign in.',
    icon: <Laptop className="h-5 w-5" aria-hidden="true" />,
  },
];

export const HowItWorks: React.FC = () => {
  return (
    <section
      id="how-it-works"
      aria-labelledby="how-it-works-heading"
      data-testid="landing-how-it-works"
      className="border-b border-[var(--border-default)] bg-[var(--bg-surface)] py-16 sm:py-20"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-[var(--accent-primary)]">
            Study Workflow
          </p>
          <h2
            id="how-it-works-heading"
            className="mt-2 text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl"
          >
            How Somali Anatomy Supports Your Learning
          </h2>
        </div>

        <ol className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
          {WORKFLOW_STEPS.map((item) => (
            <li
              key={item.step}
              className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-app)] p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-primary)]">
                  {item.icon}
                </span>
                <span className="text-xs font-bold tracking-widest text-[var(--text-muted)]">
                  STEP {item.step}
                </span>
              </div>
              <h3 className="text-base font-semibold text-[var(--text-primary)]">{item.title}</h3>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                {item.description}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
};

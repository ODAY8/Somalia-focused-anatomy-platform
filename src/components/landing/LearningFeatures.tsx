import React from 'react';
import {
  Activity,
  Award,
  BookOpen,
  Compass,
  FileText,
  Layers,
  TrendingUp,
  WifiOff,
} from 'lucide-react';

interface FeatureItem {
  title: string;
  description: string;
  icon: React.ReactNode;
}

const PLATFORM_FEATURES: FeatureItem[] = [
  {
    title: 'Interactive 3D Anatomy Explorer',
    description:
      'Orbit, zoom, isolate, and inspect male and female 3D anatomical models with independent layer visibility, opacity controls, and sectional clipping planes.',
    icon: <Compass className="h-5 w-5" aria-hidden="true" />,
  },
  {
    title: 'Structured Learning Pathways',
    description:
      'Follow organized anatomy curricula, modules, and lessons linked directly to canonical 3D structures and evidence-backed educational explanations.',
    icon: <BookOpen className="h-5 w-5" aria-hidden="true" />,
  },
  {
    title: 'Guided Dissection Regions',
    description:
      'Progressively explore anatomical layers by body region with transparent layer controls and structured step-by-step discovery.',
    icon: <Layers className="h-5 w-5" aria-hidden="true" />,
  },
  {
    title: 'Functional System Simulations',
    description:
      'Observe simplified educational physiological simulations that connect anatomical structures to functional body system concepts.',
    icon: <Activity className="h-5 w-5" aria-hidden="true" />,
  },
  {
    title: 'Assessments & 3D Identification',
    description:
      'Test anatomical recall with structured quizzes, 3D blindfolded structure identification exams, mistake reviews, and fictional educational case scenarios.',
    icon: <Award className="h-5 w-5" aria-hidden="true" />,
  },
  {
    title: 'Case-Based Study Scenarios',
    description:
      'Explore fictional educational scenarios linking anatomical structures, relationships, and physiological concepts for applied learning.',
    icon: <FileText className="h-5 w-5" aria-hidden="true" />,
  },
  {
    title: 'Spaced Repetition & Progress Tracking',
    description:
      'Track explored structures, completed lessons, weak areas, and assessment history with local spaced-repetition revision recommendations.',
    icon: <TrendingUp className="h-5 w-5" aria-hidden="true" />,
  },
  {
    title: 'Offline-First PWA & Cross-Device Sync',
    description:
      'Study reliably with local IndexedDB storage and on-demand cached assets, then sign in with a free student account to sync progress across devices.',
    icon: <WifiOff className="h-5 w-5" aria-hidden="true" />,
  },
];

export const LearningFeatures: React.FC = () => {
  return (
    <section
      id="features"
      aria-labelledby="features-heading"
      data-testid="landing-features"
      className="border-b border-[var(--border-default)] bg-[var(--bg-surface)] py-16 sm:py-20"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-[var(--accent-primary)]">
            Platform Capabilities
          </p>
          <h2
            id="features-heading"
            className="mt-2 text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl"
          >
            Everything You Need to Study Human Anatomy
          </h2>
          <p className="mt-3 text-sm text-[var(--text-secondary)] leading-relaxed">
            Built as a complete self-study and classroom companion — every capability listed below
            is live in the platform today.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PLATFORM_FEATURES.map((feature) => (
            <article
              key={feature.title}
              className="flex flex-col rounded-2xl border border-[var(--border-default)] bg-[var(--bg-app)] p-5 transition hover:border-[var(--accent-border)]"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-primary)]">
                {feature.icon}
              </div>
              <h3 className="mt-4 text-sm font-semibold text-[var(--text-primary)]">
                {feature.title}
              </h3>
              <p className="mt-2 text-xs text-[var(--text-secondary)] leading-relaxed">
                {feature.description}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};

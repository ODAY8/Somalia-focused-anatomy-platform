import React, { useState } from 'react';
import { ArrowRight, Check, Crosshair, Eye, Layers } from 'lucide-react';
import type { AppRouteKey } from '../../utils/appRouter';
import heroAtlasDark from '../../assets/landing/hero-atlas-dark.jpg';
import showcaseClinicalDark from '../../assets/landing/showcase-clinical-dark.jpg';
import showcaseAtlasLight from '../../assets/landing/showcase-atlas-light.jpg';

export interface AnatomyShowcaseProps {
  onNavigate: (route: Exclude<AppRouteKey, 'not_found'>) => void;
}

interface ShowcaseTab {
  id: string;
  label: string;
  title: string;
  description: string;
  highlights: string[];
  image: string;
  alt: string;
}

const SHOWCASE_TABS: ShowcaseTab[] = [
  {
    id: 'selection',
    label: 'Structure Selection',
    title: 'Precision Individual Structure Selection',
    description:
      'Click individual muscles, bones, organs, vessels, and nerves to isolate structures, view pointer callouts, and inspect anatomical context without visual clutter.',
    highlights: [
      '659 independently mapped male muscular structures across 5 anatomical categories',
      'Separate left and right laterality identification',
      'Single-structure callout pointer line for clear visual focus',
    ],
    image: heroAtlasDark,
    alt: '3D anatomy workspace with an individual anatomical structure highlighted and inspector overview tab open',
  },
  {
    id: 'clinical',
    label: 'Clinical Context',
    title: 'Structured Explanations & Anatomical Relationships',
    description:
      'Move beyond simple labels with structured educational explanations, system relationships, and clear evidence-governance indicators built for medical learners.',
    highlights: [
      'Structured overview, function, location, and relationship tabs',
      'Related-structure highlighting in 3D space',
      'Transparent verification status and reference citations',
    ],
    image: showcaseClinicalDark,
    alt: 'Clinical inspector panel showing structured educational anatomy details alongside the 3D human model',
  },
  {
    id: 'themes',
    label: 'Light & Dark Modes',
    title: 'Designed for Long Study Sessions',
    description:
      'Switch effortlessly between Deep Navy Dark Mode and Clinical Light Mode across desktop, tablet, and mobile devices — with full keyboard and touch support.',
    highlights: [
      'High-contrast clinical Light and Dark themes',
      'Responsive desktop workspace and mobile bottom-sheet inspector',
      'Offline-ready PWA caching for previously loaded anatomy layers',
    ],
    image: showcaseAtlasLight,
    alt: 'Somali Anatomy 3D explorer displayed in high-contrast clinical Light Mode',
  },
];

export const AnatomyShowcase: React.FC<AnatomyShowcaseProps> = ({ onNavigate }) => {
  const [activeId, setActiveId] = useState<string>(SHOWCASE_TABS[0].id);
  const current = SHOWCASE_TABS.find((t) => t.id === activeId) ?? SHOWCASE_TABS[0];

  return (
    <section
      id="showcase"
      aria-labelledby="showcase-heading"
      data-testid="landing-showcase"
      className="border-b border-[var(--border-default)] bg-[var(--bg-app)] py-16 sm:py-20"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-[var(--accent-primary)]">
            Interactive 3D Workspace
          </p>
          <h2
            id="showcase-heading"
            className="mt-2 text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl"
          >
            Built for Focused Anatomical Exploration
          </h2>
          <p className="mt-3 text-sm text-[var(--text-secondary)] leading-relaxed">
            Every view in Somali Anatomy pairs real 3D spatial exploration with structured learning
            tools — loaded on demand when you launch the lab.
          </p>
        </div>

        {/* Interactive Tab Selector */}
        <div
          role="tablist"
          aria-label="Workspace preview views"
          className="mt-8 flex flex-wrap gap-2"
        >
          {SHOWCASE_TABS.map((tab) => {
            const selected = tab.id === current.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={selected}
                data-testid={`showcase-tab-${tab.id}`}
                onClick={() => setActiveId(tab.id)}
                className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold transition ${
                  selected
                    ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                    : 'border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                }`}
              >
                {tab.id === 'selection' && <Crosshair className="h-3.5 w-3.5" aria-hidden="true" />}
                {tab.id === 'clinical' && <Layers className="h-3.5 w-3.5" aria-hidden="true" />}
                {tab.id === 'themes' && <Eye className="h-3.5 w-3.5" aria-hidden="true" />}
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Preview Grid */}
        <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12 items-center rounded-2xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-5 sm:p-6 shadow-sm">
          <div className="lg:col-span-7 overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--bg-app)]">
            <img
              src={current.image}
              width={1200}
              height={631}
              loading="lazy"
              alt={current.alt}
              className="block h-auto w-full object-cover"
            />
          </div>

          <div className="lg:col-span-5 space-y-4">
            <h3 className="text-xl font-bold tracking-tight text-[var(--text-primary)]">
              {current.title}
            </h3>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              {current.description}
            </p>
            <ul className="space-y-2.5 pt-1">
              {current.highlights.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-2.5 text-xs text-[var(--text-secondary)]"
                >
                  <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[var(--accent-primary)]">
                    <Check className="h-3 w-3" aria-hidden="true" />
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => onNavigate('anatomy_lab')}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] px-4 py-2.5 text-xs font-semibold text-[var(--accent-text)] transition hover:brightness-105"
              >
                Open 3D Anatomy Explorer
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

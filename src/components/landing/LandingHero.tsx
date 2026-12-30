import React from 'react';
import { ArrowRight, CheckCircle2, Layers, ShieldCheck, Sparkles } from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';
import type { AppRouteKey } from '../../utils/appRouter';
import heroAtlasDark from '../../assets/landing/hero-atlas-dark.jpg';
import showcaseAtlasLight from '../../assets/landing/showcase-atlas-light.jpg';

export interface LandingHeroProps {
  isAuthenticated: boolean;
  userDisplayName: string | null;
  onNavigate: (route: Exclude<AppRouteKey, 'not_found'>) => void;
}

const HERO_METRICS = [
  { value: '659', label: 'Mapped male muscular structures' },
  { value: '6', label: 'Interactive body systems' },
  { value: 'Offline', label: 'Local-first study & cloud sync' },
] as const;

export const LandingHero: React.FC<LandingHeroProps> = ({
  isAuthenticated,
  userDisplayName,
  onNavigate,
}) => {
  const { resolvedTheme } = useTheme();
  const previewSrc = resolvedTheme === 'light' ? showcaseAtlasLight : heroAtlasDark;

  return (
    <section
      id="top"
      aria-labelledby="landing-hero-heading"
      data-testid="landing-hero"
      className="relative overflow-hidden border-b border-[var(--border-default)]"
      style={{ background: 'var(--bg-stage)' }}
    >
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left Copy Column */}
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3.5 py-1.5 text-xs font-semibold text-[var(--accent-text)]">
              <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>SOMALI ANATOMY · Interactive 3D Medical Education</span>
            </div>

            <h1
              id="landing-hero-heading"
              className="text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl lg:text-5xl leading-[1.12]"
            >
              Discover the Human Body.{' '}
              <span className="text-[var(--accent-primary)]">Understand Anatomy.</span>
            </h1>

            <p className="text-base text-[var(--text-secondary)] leading-relaxed max-w-xl">
              Explore interactive 3D human anatomy through an engaging medical learning experience
              designed for students and educators — with individually selectable structures, guided
              dissection, structured explanations, and self-assessments.
            </p>

            {/* Primary & Secondary CTAs */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              {isAuthenticated ? (
                <>
                  <button
                    type="button"
                    data-testid="hero-open-lab-btn"
                    onClick={() => onNavigate('home')}
                    className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] px-6 py-3 text-sm font-semibold text-[var(--accent-text)] shadow-sm transition hover:brightness-105"
                  >
                    Open Anatomy Lab
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    data-testid="hero-direct-atlas-btn"
                    onClick={() => onNavigate('anatomy_lab')}
                    className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-5 py-3 text-sm font-semibold text-[var(--text-primary)] transition hover:bg-[var(--bg-subtle)]"
                  >
                    Launch 3D Atlas
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    data-testid="hero-explore-btn"
                    onClick={() => onNavigate('home')}
                    className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] px-6 py-3 text-sm font-semibold text-[var(--accent-text)] shadow-sm transition hover:brightness-105"
                  >
                    Explore the Platform
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    data-testid="hero-signin-btn"
                    onClick={() => onNavigate('sign_in')}
                    className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-5 py-3 text-sm font-semibold text-[var(--text-primary)] transition hover:bg-[var(--bg-subtle)]"
                  >
                    Sign In
                  </button>
                </>
              )}
            </div>

            {isAuthenticated && userDisplayName && (
              <p className="text-xs text-[var(--text-muted)] flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-[var(--status-success-text)]" aria-hidden="true" />
                Signed in as <span className="font-medium text-[var(--text-secondary)]">{userDisplayName}</span>
              </p>
            )}

            {/* Factual Platform Metrics */}
            <dl className="grid grid-cols-3 gap-3 pt-4 border-t border-[var(--border-default)]">
              {HERO_METRICS.map((m) => (
                <div key={m.label}>
                  <dt className="text-[11px] text-[var(--text-muted)] leading-snug">{m.label}</dt>
                  <dd className="mt-0.5 text-lg sm:text-xl font-bold tracking-tight text-[var(--text-primary)]">
                    {m.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          {/* Right Preview Column (Static optimized capture — zero WebGL/GLB on /) */}
          <div className="lg:col-span-6">
            <div className="relative rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-2.5 shadow-2xl">
              <div className="flex items-center justify-between gap-2 px-2 pb-2 text-[11px] text-[var(--text-muted)]">
                <span className="inline-flex items-center gap-1.5 font-medium text-[var(--text-secondary)]">
                  <Layers className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
                  3D Clinical Atlas Workspace Preview
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border-default)] bg-[var(--bg-subtle)] px-2 py-0.5 text-[10px]">
                  <ShieldCheck className="h-3 w-3 text-[var(--accent-primary)]" aria-hidden="true" />
                  Male &amp; Female Models
                </span>
              </div>

              <div className="overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--bg-app)]">
                <img
                  src={previewSrc}
                  width={1200}
                  height={631}
                  alt="Somali Anatomy interactive 3D human anatomy workspace showing individual structure selection and clinical inspector panel"
                  className="block h-auto w-full object-cover"
                />
              </div>

              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 px-2 text-[11px] text-[var(--text-muted)]">
                <span>Individual structure picking · Sectional planes · Guided study</span>
                <button
                  type="button"
                  onClick={() => onNavigate('anatomy_lab')}
                  className="font-semibold text-[var(--accent-primary)] hover:underline"
                >
                  Open live 3D viewer →
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

import React from 'react';
import { ArrowRight } from 'lucide-react';
import type { AppRouteKey } from '../../utils/appRouter';

export interface LandingCTAProps {
  isAuthenticated: boolean;
  onNavigate: (route: Exclude<AppRouteKey, 'not_found'>) => void;
}

export const LandingCTA: React.FC<LandingCTAProps> = ({ isAuthenticated, onNavigate }) => {
  return (
    <section
      aria-labelledby="landing-cta-heading"
      data-testid="landing-cta"
      className="border-b border-[var(--border-default)] bg-[var(--bg-surface)] py-16 sm:py-20"
    >
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div
          className="rounded-3xl border border-[var(--accent-border)] p-8 sm:p-10 text-center space-y-5 shadow-lg"
          style={{ background: 'var(--bg-stage)' }}
        >
          <p className="text-xs font-semibold uppercase tracking-widest text-[var(--accent-primary)]">
            Start Studying Today
          </p>
          <h2
            id="landing-cta-heading"
            className="text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl"
          >
            Ready to Explore Interactive 3D Human Anatomy?
          </h2>
          <p className="mx-auto max-w-xl text-sm text-[var(--text-secondary)] leading-relaxed">
            Open the anatomy lab directly in your browser or create a free student account to save
            and sync your learning progress across devices.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            {isAuthenticated ? (
              <button
                type="button"
                data-testid="cta-open-lab-btn"
                onClick={() => onNavigate('home')}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] px-6 py-3 text-sm font-semibold text-[var(--accent-text)] transition hover:brightness-105"
              >
                Open Anatomy Lab
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : (
              <>
                <button
                  type="button"
                  data-testid="cta-explore-btn"
                  onClick={() => onNavigate('home')}
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] px-6 py-3 text-sm font-semibold text-[var(--accent-text)] transition hover:brightness-105"
                >
                  Explore the Platform
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  data-testid="cta-register-btn"
                  onClick={() => onNavigate('register')}
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-5 py-3 text-sm font-semibold text-[var(--text-primary)] transition hover:bg-[var(--bg-subtle)]"
                >
                  Create Student Account
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

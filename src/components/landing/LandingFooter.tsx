import React from 'react';
import type { AppRouteKey } from '../../utils/appRouter';

export interface LandingFooterProps {
  onNavigate: (route: Exclude<AppRouteKey, 'not_found'>) => void;
}

export const LandingFooter: React.FC<LandingFooterProps> = ({ onNavigate }) => {
  return (
    <footer
      data-testid="landing-footer"
      className="bg-[var(--bg-app)] py-12 text-xs text-[var(--text-muted)]"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
          <div className="md:col-span-5 space-y-2.5">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[11px] font-bold text-[var(--accent-primary)]">
                SA
              </span>
              <span className="text-sm font-bold tracking-wide uppercase text-[var(--text-primary)]">
                Somali Anatomy
              </span>
            </div>
            <p className="leading-relaxed max-w-sm">
              Interactive 3D human anatomy education platform at{' '}
              <span className="text-[var(--text-secondary)]">somanatomy.online</span>. Built for
              students and educators for educational study only.
            </p>
          </div>

          <div className="md:col-span-3 space-y-2">
            <div className="font-semibold text-[var(--text-primary)]">Platform</div>
            <ul className="space-y-1.5">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('home')}
                  className="hover:text-[var(--accent-primary)] transition"
                >
                  Workspace Dashboard
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('anatomy_lab')}
                  className="hover:text-[var(--accent-primary)] transition"
                >
                  3D Anatomy Explorer
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('learning')}
                  className="hover:text-[var(--accent-primary)] transition"
                >
                  Learning Pathways
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('assessments')}
                  className="hover:text-[var(--accent-primary)] transition"
                >
                  Assessments &amp; Practice
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4 space-y-2">
            <div className="font-semibold text-[var(--text-primary)]">
              Anatomical Attribution &amp; Licensing
            </div>
            <p className="leading-relaxed">
              3D anatomical models and workspace previews incorporate assets derived from{' '}
              <span className="text-[var(--text-secondary)]">Z-Anatomy</span> (licensed under{' '}
              <span className="text-[var(--text-secondary)]">CC BY-SA 4.0</span>). Full model
              credits and licensing details are available inside the platform About page.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-default)] pt-6 text-[11px]">
          <span>© {new Date().getFullYear()} Somali Anatomy. Educational anatomy platform.</span>
          <span>Not intended for clinical diagnosis or patient medical care.</span>
        </div>
      </div>
    </footer>
  );
};

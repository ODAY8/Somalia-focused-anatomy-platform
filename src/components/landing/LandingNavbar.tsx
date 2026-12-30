import React, { useState } from 'react';
import { ArrowRight, Menu, Moon, Sun, X } from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';
import type { AppRouteKey } from '../../utils/appRouter';

export interface LandingNavbarProps {
  isAuthenticated: boolean;
  userDisplayName: string | null;
  onNavigate: (route: Exclude<AppRouteKey, 'not_found'>) => void;
}

const SECTION_LINKS = [
  { href: '#showcase', label: '3D Atlas' },
  { href: '#features', label: 'Features' },
  { href: '#systems', label: 'Body Systems' },
  { href: '#how-it-works', label: 'How It Works' },
  { href: '#mission', label: 'Mission' },
] as const;

export const LandingNavbar: React.FC<LandingNavbarProps> = ({
  isAuthenticated,
  userDisplayName,
  onNavigate,
}) => {
  const { resolvedTheme, toggleTheme } = useTheme();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header
      data-testid="landing-navbar"
      className="sticky top-0 z-40 border-b border-[var(--border-default)] bg-[var(--bg-app)]/90 backdrop-blur-md"
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <a
          href="#top"
          className="flex items-center gap-2.5 text-[var(--text-primary)] no-underline focus-visible:rounded-lg"
          aria-label="Somali Anatomy home"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] text-xs font-bold tracking-tight text-[var(--accent-primary)]">
            SA
          </span>
          <span className="flex flex-col leading-tight">
            <span className="text-sm font-bold tracking-wide uppercase text-[var(--text-primary)]">
              Somali Anatomy
            </span>
            <span className="text-[11px] text-[var(--text-muted)]">
              Clinical 3D Learning
            </span>
          </span>
        </a>

        {/* Desktop Section Links */}
        <nav aria-label="Landing page sections" className="hidden md:flex items-center gap-6">
          {SECTION_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-xs font-medium text-[var(--text-secondary)] transition hover:text-[var(--accent-primary)]"
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Actions */}
        <div className="hidden md:flex items-center gap-2.5">
          <button
            type="button"
            data-testid="landing-theme-toggle"
            onClick={toggleTheme}
            aria-label={`Switch to ${resolvedTheme === 'dark' ? 'Light' : 'Dark'} Mode`}
            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            {resolvedTheme === 'dark' ? (
              <Sun className="h-4 w-4 text-amber-400" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4 text-sky-600" aria-hidden="true" />
            )}
          </button>

          {isAuthenticated ? (
            <button
              type="button"
              data-testid="landing-nav-open-lab-btn"
              onClick={() => onNavigate('home')}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] px-4 py-2 text-xs font-semibold text-[var(--accent-text)] transition hover:brightness-105"
            >
              Open Anatomy Lab
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : (
            <>
              <button
                type="button"
                data-testid="landing-nav-signin-btn"
                onClick={() => onNavigate('sign_in')}
                className="inline-flex min-h-[40px] items-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] transition hover:bg-[var(--bg-subtle)]"
              >
                Sign In
              </button>
              <button
                type="button"
                data-testid="landing-nav-register-btn"
                onClick={() => onNavigate('register')}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] px-4 py-2 text-xs font-semibold text-[var(--accent-text)] transition hover:brightness-105"
              >
                Create Account
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </>
          )}
        </div>

        {/* Mobile Controls */}
        <div className="flex md:hidden items-center gap-2">
          <button
            type="button"
            data-testid="landing-mobile-theme-toggle"
            onClick={toggleTheme}
            aria-label={`Switch to ${resolvedTheme === 'dark' ? 'Light' : 'Dark'} Mode`}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
          >
            {resolvedTheme === 'dark' ? (
              <Sun className="h-4 w-4 text-amber-400" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4 text-sky-600" aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            data-testid="landing-mobile-menu-btn"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-primary)]"
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown */}
      {mobileMenuOpen && (
        <div
          data-testid="landing-mobile-menu"
          className="md:hidden border-t border-[var(--border-default)] bg-[var(--bg-surface)] px-4 py-4 space-y-3"
        >
          <nav aria-label="Mobile landing navigation" className="flex flex-col space-y-1">
            {SECTION_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-[44px] items-center rounded-lg px-3 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="border-t border-[var(--border-default)] pt-3 flex flex-col gap-2">
            {isAuthenticated ? (
              <>
                {userDisplayName && (
                  <p className="px-1 text-xs text-[var(--text-muted)]">
                    Signed in as {userDisplayName}
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onNavigate('home');
                  }}
                  className="w-full min-h-[44px] rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-text)]"
                >
                  Open Anatomy Lab
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onNavigate('home');
                  }}
                  className="w-full min-h-[44px] rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-text)]"
                >
                  Explore the Platform
                </button>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onNavigate('sign_in');
                    }}
                    className="min-h-[44px] rounded-lg border border-[var(--border-strong)] bg-[var(--bg-app)] px-3 py-2 text-sm font-medium text-[var(--text-primary)]"
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onNavigate('register');
                    }}
                    className="min-h-[44px] rounded-lg border border-[var(--border-strong)] bg-[var(--bg-app)] px-3 py-2 text-sm font-medium text-[var(--text-primary)]"
                  >
                    Register
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
};

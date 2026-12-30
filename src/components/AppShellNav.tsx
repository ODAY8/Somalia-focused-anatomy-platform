import React from 'react';
import {
  Award,
  BookOpen,
  Building2,
  Compass,
  GraduationCap,
  Home,
  Moon,
  Sun,
  User,
} from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';
import type { PlatformRole } from '../types/platform';

export type PrimaryNavDestination =
  | 'home'
  | 'explore'
  | 'learn'
  | 'assess'
  | 'profile'
  | 'role_workspace';

interface AppShellNavProps {
  activeDestination: PrimaryNavDestination;
  onSelectDestination: (dest: PrimaryNavDestination) => void;
  userRole: PlatformRole | null;
  userDisplayName: string | null;
  compactDesktop?: boolean;
}

export const AppShellNav: React.FC<AppShellNavProps> = React.memo(
  ({
    activeDestination,
    onSelectDestination,
    userRole,
    userDisplayName,
    compactDesktop = false,
  }) => {
    const { resolvedTheme, toggleTheme } = useTheme();

    const navItems: {
      id: PrimaryNavDestination;
      label: string;
      icon: React.ReactNode;
      testId: string;
    }[] = [
      { id: 'home', label: 'Home', icon: <Home className="h-4 w-4" />, testId: 'nav-dest-home' },
      { id: 'explore', label: 'Explore', icon: <Compass className="h-4 w-4" />, testId: 'nav-dest-explore' },
      { id: 'learn', label: 'Learn', icon: <BookOpen className="h-4 w-4" />, testId: 'nav-dest-learn' },
      { id: 'assess', label: 'Assess', icon: <Award className="h-4 w-4" />, testId: 'nav-dest-assess' },
      ...(userRole === 'teacher'
        ? [
            {
              id: 'role_workspace' as const,
              label: 'Teaching',
              icon: <GraduationCap className="h-4 w-4" />,
              testId: 'nav-dest-teaching',
            },
          ]
        : userRole === 'institution_admin'
          ? [
              {
                id: 'role_workspace' as const,
                label: 'Institution',
                icon: <Building2 className="h-4 w-4" />,
                testId: 'nav-dest-institution',
              },
            ]
          : []),
      { id: 'profile', label: 'Profile', icon: <User className="h-4 w-4" />, testId: 'nav-dest-profile' },
    ];

    return (
      <>
        {/* Desktop Clinical Navigation Rail (>= 1024px) */}
        <nav
          aria-label="Primary navigation"
          data-testid="desktop-primary-nav"
          className={`hidden lg:flex h-full shrink-0 flex-col border-r border-[var(--border-default)] bg-[var(--bg-surface)] transition-[width] duration-200 z-30 ${
            compactDesktop ? 'w-[68px]' : 'w-[224px]'
          }`}
        >
          {/* Brand Header */}
          <div className="flex h-14 items-center gap-2.5 border-b border-[var(--border-default)] px-3.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-primary)] font-bold text-xs">
              VA
            </div>
            {!compactDesktop && (
              <div className="min-w-0">
                <div className="text-sm font-bold tracking-tight text-[var(--text-primary)] truncate">
                  Virtual Anatomy Lab
                </div>
                <div className="text-[11px] text-[var(--text-muted)] truncate">
                  Clinical 3D Platform
                </div>
              </div>
            )}
          </div>

          {/* Primary Destinations */}
          <div className="flex-1 space-y-1 p-2.5 overflow-y-auto">
            {navItems.map((item) => {
              const active = activeDestination === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-testid={item.testId}
                  aria-current={active ? 'page' : undefined}
                  title={compactDesktop ? item.label : undefined}
                  onClick={() => onSelectDestination(item.id)}
                  className={`flex w-full min-h-[40px] items-center gap-3 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                    compactDesktop ? 'justify-center px-0' : ''
                  } ${
                    active
                      ? 'border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                      : 'border border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <span className="shrink-0">{item.icon}</span>
                  {!compactDesktop && <span className="truncate">{item.label}</span>}
                </button>
              );
            })}
          </div>

          {/* Footer: Theme Toggle + User Status */}
          <div className="border-t border-[var(--border-default)] p-2.5 space-y-2">
            <button
              type="button"
              data-testid="theme-toggle-btn"
              onClick={toggleTheme}
              aria-label={`Switch to ${resolvedTheme === 'dark' ? 'Light' : 'Dark'} Mode`}
              title={`Switch to ${resolvedTheme === 'dark' ? 'Light' : 'Dark'} Mode`}
              className={`flex w-full min-h-[38px] items-center gap-2.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-subtle)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] transition hover:text-[var(--text-primary)] ${
                compactDesktop ? 'justify-center px-0' : ''
              }`}
            >
              {resolvedTheme === 'dark' ? (
                <Sun className="h-4 w-4 text-amber-400 shrink-0" />
              ) : (
                <Moon className="h-4 w-4 text-sky-600 shrink-0" />
              )}
              {!compactDesktop && (
                <span>{resolvedTheme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
              )}
            </button>

            {!compactDesktop && (
              <div className="px-2 py-1 text-[11px] text-[var(--text-muted)] truncate">
                {userDisplayName ? userDisplayName : 'Anonymous Offline Mode'}
              </div>
            )}
          </div>
        </nav>

        {/* Mobile & Tablet Bottom Navigation Bar (< 1024px) */}
        <nav
          aria-label="Mobile primary navigation"
          data-testid="mobile-bottom-nav"
          className="fixed inset-x-0 bottom-0 z-40 flex lg:hidden min-h-14 items-center justify-around border-t border-[var(--border-default)] bg-[var(--bg-surface)]/95 backdrop-blur-md px-1 pb-[env(safe-area-inset-bottom)]"
        >
          {navItems.slice(0, 5).map((item) => {
            const active = activeDestination === item.id;
            return (
              <button
                key={item.id}
                type="button"
                data-testid={`mobile-${item.testId}`}
                aria-current={active ? 'page' : undefined}
                onClick={() => onSelectDestination(item.id)}
                className={`flex min-h-[44px] min-w-[56px] flex-col items-center justify-center gap-0.5 rounded-lg px-2 py-1 text-[11px] font-medium transition ${
                  active
                    ? 'text-[var(--accent-primary)] font-semibold'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </>
    );
  }
);

AppShellNav.displayName = 'AppShellNav';

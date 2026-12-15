import {
  Activity,
  BookOpen,
  Box,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  LayoutGrid,
  Settings,
  X,
} from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { brandAssets } from '@/assets';
import { PRIMARY_NAVIGATION } from '@/data';
import type { NavigationIconKey, NavigationItem } from '@/types';

const NAVIGATION_ICONS: Record<NavigationIconKey, typeof LayoutGrid> = {
  dashboard: LayoutGrid,
  explorer: Box,
  systems: Activity,
  learning: BookOpen,
  assessments: ClipboardCheck,
  settings: Settings,
};

export interface SidebarProps {
  readonly collapsed: boolean;
  readonly mobileOpen: boolean;
  readonly onToggleCollapse: () => void;
  readonly onCloseMobile: () => void;
}

function SidebarNavItem({
  item,
  collapsed,
  onSelect,
}: {
  readonly item: NavigationItem;
  readonly collapsed: boolean;
  readonly onSelect?: () => void;
}) {
  const Icon = NAVIGATION_ICONS[item.icon];

  return (
    <NavLink
      to={item.path}
      onClick={onSelect}
      title={collapsed ? item.label : undefined}
      className={({ isActive }) =>
        [
          'group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors duration-150',
          isActive
            ? 'bg-medical-blue text-ink-inverse shadow-xs'
            : 'text-ink-inverse-muted hover:bg-navy-elevated hover:text-ink-inverse',
          collapsed ? 'justify-center px-2' : '',
        ]
          .filter(Boolean)
          .join(' ')
      }
    >
      <Icon className="h-[1.125rem] w-[1.125rem] shrink-0" aria-hidden="true" />
      {collapsed ? (
        <span className="sr-only">{item.label}</span>
      ) : (
        <span className="truncate">{item.label}</span>
      )}
    </NavLink>
  );
}

export function Sidebar({
  collapsed,
  mobileOpen,
  onToggleCollapse,
  onCloseMobile,
}: SidebarProps) {
  const primaryItems = PRIMARY_NAVIGATION.filter(
    (item) => item.section === 'primary',
  );
  const workspaceItems = PRIMARY_NAVIGATION.filter(
    (item) => item.section === 'workspace',
  );

  const renderSidebarContent = (isMobileDrawer: boolean) => {
    const isCompact = !isMobileDrawer && collapsed;

    return (
      <div className="flex h-full flex-col bg-navy text-ink-inverse">
        {/* Brand Header */}
        <div
          className={`flex h-16 shrink-0 items-center border-b border-navy-border ${
            isCompact ? 'justify-center px-3' : 'justify-between px-4'
          }`}
        >
          <div className="flex min-w-0 items-center gap-3">
            <img
              src={brandAssets.logoMarkUrl}
              alt="Virtual Anatomy Lab"
              className="h-9 w-9 shrink-0 rounded-lg"
            />
            {!isCompact ? (
              <div className="min-w-0">
                <p className="truncate font-display text-sm font-semibold tracking-tight text-ink-inverse">
                  Virtual Anatomy Lab
                </p>
                <p className="truncate font-mono text-[11px] text-ink-inverse-muted">
                  Medical Education Platform
                </p>
              </div>
            ) : null}
          </div>

          {isMobileDrawer ? (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation menu"
              className="flex h-8 w-8 items-center justify-center rounded-md text-ink-inverse-muted transition-colors hover:bg-navy-elevated hover:text-ink-inverse"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : null}
        </div>

        {/* Navigation Links */}
        <nav
          aria-label="Main navigation"
          className="flex flex-1 flex-col justify-between overflow-y-auto px-3 py-4"
        >
          <div className="space-y-6">
            <div>
              {!isCompact ? (
                <p className="mb-2 px-3 font-mono text-[10px] font-medium uppercase tracking-widest text-ink-inverse-muted/75">
                  Curriculum
                </p>
              ) : null}
              <div className="space-y-1">
                {primaryItems.map((item) => (
                  <SidebarNavItem
                    key={item.id}
                    item={item}
                    collapsed={isCompact}
                    onSelect={isMobileDrawer ? onCloseMobile : undefined}
                  />
                ))}
              </div>
            </div>

            <div className="border-t border-navy-border pt-4">
              {!isCompact ? (
                <p className="mb-2 px-3 font-mono text-[10px] font-medium uppercase tracking-widest text-ink-inverse-muted/75">
                  Workspace
                </p>
              ) : null}
              <div className="space-y-1">
                {workspaceItems.map((item) => (
                  <SidebarNavItem
                    key={item.id}
                    item={item}
                    collapsed={isCompact}
                    onSelect={isMobileDrawer ? onCloseMobile : undefined}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Footer / Collapse Control */}
          <div className="mt-6 space-y-3 border-t border-navy-border pt-4">
            {!isCompact ? (
              <div className="rounded-lg border border-navy-border bg-navy-elevated/70 px-3 py-2.5">
                <p className="font-mono text-[10px] uppercase tracking-wider text-ink-inverse-muted">
                  Milestone 01
                </p>
                <p className="mt-0.5 text-xs font-medium text-ink-inverse">
                  Platform Foundation
                </p>
                <p className="mt-1 text-[11px] leading-snug text-ink-inverse-muted">
                  3D asset ingestion &amp; FastAPI services scheduled for next phase.
                </p>
              </div>
            ) : null}

            {!isMobileDrawer ? (
              <button
                type="button"
                onClick={onToggleCollapse}
                aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                className={`flex w-full items-center rounded-lg border border-navy-border px-2.5 py-2 text-xs font-medium text-ink-inverse-muted transition-colors hover:bg-navy-elevated hover:text-ink-inverse ${
                  isCompact ? 'justify-center' : 'justify-between'
                }`}
              >
                {!isCompact ? <span>Collapse sidebar</span> : null}
                {collapsed ? (
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            ) : null}
          </div>
        </nav>
      </div>
    );
  };

  return (
    <>
      {/* Desktop / Laptop Persistent Sidebar */}
      <aside
        className={`hidden shrink-0 border-r border-navy-border transition-[width] duration-200 lg:block ${
          collapsed ? 'w-[4.75rem]' : 'w-[16.5rem]'
        }`}
      >
        <div className="sticky top-0 h-screen">
          {renderSidebarContent(false)}
        </div>
      </aside>

      {/* Tablet / Narrow Viewport Slide-Over Drawer */}
      {mobileOpen ? (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div
            className="fixed inset-0 bg-navy/60 backdrop-blur-[2px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full w-72 max-w-[85vw] shadow-overlay">
            {renderSidebarContent(true)}
          </div>
        </div>
      ) : null}
    </>
  );
}

import { Globe, Menu, Layers } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { PRIMARY_NAVIGATION } from '@/data';
import { Badge, Button } from '@/components/ui';
import type { SupportedLocale } from '@/types';

export interface TopNavProps {
  readonly locale: SupportedLocale;
  readonly onLocaleChange: (locale: SupportedLocale) => void;
  readonly onOpenMobileMenu: () => void;
}

function resolveSectionLabel(pathname: string): {
  readonly title: string;
  readonly section: string;
} {
  if (pathname.startsWith('/systems/')) {
    const slug = pathname.replace('/systems/', '').split('/')[0] ?? '';
    const formatted = slug
      .split('-')
      .map((part) => (part ? `${part[0]?.toUpperCase() ?? ''}${part.slice(1)}` : ''))
      .join(' ');
    return {
      section: 'Body Systems',
      title: `${formatted} System`,
    };
  }

  if (pathname.startsWith('/explorer/structures')) {
    return {
      section: 'Anatomy Explorer',
      title: 'Structure Details',
    };
  }

  if (pathname.startsWith('/learning/progress')) {
    return {
      section: 'Learning Center',
      title: 'Learning Progress',
    };
  }

  const matched = PRIMARY_NAVIGATION.find(
    (item) => pathname === item.path || pathname.startsWith(`${item.path}/`),
  );

  if (matched) {
    return {
      section: 'Virtual Anatomy Lab',
      title: matched.label,
    };
  }

  return {
    section: 'Virtual Anatomy Lab',
    title: 'Overview',
  };
}

export function TopNav({
  locale,
  onLocaleChange,
  onOpenMobileMenu,
}: TopNavProps) {
  const location = useLocation();
  const routeContext = resolveSectionLabel(location.pathname);

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-line-subtle bg-surface/95 px-4 backdrop-blur-sm sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-line-subtle text-ink-secondary transition-colors hover:bg-surface-subtle hover:text-ink-primary lg:hidden"
        >
          <Menu className="h-4 w-4" aria-hidden="true" />
        </button>

        <div className="min-w-0">
          <p className="truncate font-mono text-[11px] uppercase tracking-wider text-ink-muted">
            {routeContext.section}
          </p>
          <p className="truncate font-display text-sm font-semibold text-ink-primary sm:text-base">
            {routeContext.title}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2.5 sm:gap-3">
        <Badge variant="info" className="hidden md:inline-flex">
          Foundation Architecture
        </Badge>

        {/* Bilingual Locale Switcher (EN active, SO content schema ready) */}
        <div
          className="flex items-center rounded-lg border border-line-subtle bg-surface-subtle p-0.5"
          role="group"
          aria-label="Content language preference"
        >
          <span
            className="hidden items-center px-2 text-ink-muted sm:inline-flex"
            aria-hidden="true"
          >
            <Globe className="h-3.5 w-3.5" />
          </span>
          <button
            type="button"
            onClick={() => onLocaleChange('en')}
            aria-pressed={locale === 'en'}
            className={`rounded-md px-2 py-1 font-mono text-xs font-medium transition-colors ${
              locale === 'en'
                ? 'bg-surface text-ink-primary shadow-xs'
                : 'text-ink-secondary hover:text-ink-primary'
            }`}
          >
            EN
          </button>
          <button
            type="button"
            onClick={() => onLocaleChange('so')}
            aria-pressed={locale === 'so'}
            title="Somali explanations will populate as faculty translations are added; falls back to English where pending."
            className={`rounded-md px-2 py-1 font-mono text-xs font-medium transition-colors ${
              locale === 'so'
                ? 'bg-surface text-ink-primary shadow-xs'
                : 'text-ink-secondary hover:text-ink-primary'
            }`}
          >
            SO
          </button>
        </div>

        {location.pathname !== '/explorer' ? (
          <Link to="/explorer" className="hidden sm:inline-flex">
            <Button
              size="sm"
              variant="secondary"
              leftIcon={<Layers className="h-3.5 w-3.5" />}
            >
              3D Explorer
            </Button>
          </Link>
        ) : null}
      </div>
    </header>
  );
}

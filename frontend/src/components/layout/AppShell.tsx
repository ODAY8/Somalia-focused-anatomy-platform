import { useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { ErrorBoundary } from '@/components/ui';
import { useLocale } from '@/hooks';
import { Sidebar } from './Sidebar';
import { TopNav } from './TopNav';

export interface AppOutletContext {
  readonly locale: 'en' | 'so';
  readonly setLocale: (locale: 'en' | 'so') => void;
}

export function AppShell() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { locale, setLocale } = useLocale();

  useEffect(() => {
    if (!mobileMenuOpen) {
      return undefined;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileMenuOpen]);

  return (
    <div className="flex min-h-screen bg-canvas text-ink-primary">
      <Sidebar
        collapsed={sidebarCollapsed}
        mobileOpen={mobileMenuOpen}
        onToggleCollapse={() => setSidebarCollapsed((value) => !value)}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopNav
          locale={locale}
          onLocaleChange={setLocale}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto w-full max-w-[88rem]">
            <ErrorBoundary
              title="Module view interrupted"
              description="An unexpected error occurred while rendering this route. Navigation remains available."
            >
              <Outlet context={{ locale, setLocale } satisfies AppOutletContext} />
            </ErrorBoundary>
          </div>
        </main>
      </div>
    </div>
  );
}

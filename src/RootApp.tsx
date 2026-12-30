import React, { Suspense, useCallback, useEffect, useState } from 'react';
import { useAuth } from './contexts/AuthContext';
import {
  APP_ROUTE_CHANGE_EVENT,
  getCurrentAppRoute,
  isWorkspaceRoute,
  navigateToRoute,
  type AppRouteKey,
} from './utils/appRouter';
import { LandingPage } from './components/landing/LandingPage';

// Lazy-load the full 3D anatomy workspace so `/` never downloads Three.js, R3F, Drei, or BVH.
const WorkspaceApp = React.lazy(() => import('./App'));

const WorkspaceLoadingFallback: React.FC = () => (
  <div
    data-testid="workspace-loading-fallback"
    className="flex h-full w-full flex-col items-center justify-center bg-[var(--bg-app)] text-[var(--text-primary)] px-6"
    role="status"
    aria-live="polite"
  >
    <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-primary)] font-bold text-sm mb-4">
      SA
    </div>
    <div className="text-sm font-semibold tracking-tight text-[var(--text-primary)]">
      Loading Somali Anatomy Workspace…
    </div>
    <p className="mt-1.5 text-xs text-[var(--text-muted)] text-center max-w-sm">
      Preparing the interactive 3D clinical atlas and learning modules.
    </p>
  </div>
);

export const RootApp: React.FC = () => {
  const auth = useAuth();
  const [route, setRoute] = useState<AppRouteKey>(() => getCurrentAppRoute());

  const handleNavigate = useCallback((target: Exclude<AppRouteKey, 'not_found'>) => {
    navigateToRoute(target);
    setRoute(target);
  }, []);

  useEffect(() => {
    const syncRoute = () => setRoute(getCurrentAppRoute());
    window.addEventListener('popstate', syncRoute);
    window.addEventListener(APP_ROUTE_CHANGE_EVENT, syncRoute);
    return () => {
      window.removeEventListener('popstate', syncRoute);
      window.removeEventListener(APP_ROUTE_CHANGE_EVENT, syncRoute);
    };
  }, []);

  // Preserve Supabase password recovery and callback error flows even if redirected to `/`
  useEffect(() => {
    if ((auth.isPasswordRecovery || Boolean(auth.callbackError)) && !isWorkspaceRoute(route)) {
      navigateToRoute('account');
      setRoute('account');
    }
  }, [auth.isPasswordRecovery, auth.callbackError, route]);

  if (route === 'landing') {
    return <LandingPage onNavigate={handleNavigate} />;
  }

  if (route === 'not_found') {
    return (
      <main
        data-testid="not-found-page"
        className="flex h-full w-full flex-col items-center justify-center bg-[var(--bg-app)] text-[var(--text-primary)] px-6 text-center"
      >
        <p className="text-xs font-semibold uppercase tracking-widest text-[var(--accent-primary)]">
          404 · Page Not Found
        </p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-[var(--text-primary)]">
          We couldn&apos;t find that page
        </h1>
        <p className="mt-2 max-w-md text-sm text-[var(--text-secondary)]">
          Return to the Somali Anatomy home page or open the 3D anatomy workspace directly.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => handleNavigate('landing')}
            className="min-h-[44px] rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-5 py-2.5 text-sm font-medium text-[var(--text-primary)] transition hover:bg-[var(--bg-subtle)]"
          >
            Back to Home
          </button>
          <button
            type="button"
            onClick={() => handleNavigate('home')}
            className="min-h-[44px] rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-text)] transition hover:brightness-105"
          >
            Open Anatomy Lab
          </button>
        </div>
      </main>
    );
  }

  return (
    <Suspense fallback={<WorkspaceLoadingFallback />}>
      <WorkspaceApp />
    </Suspense>
  );
};

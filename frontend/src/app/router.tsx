import { Suspense, lazy } from 'react';
import { Navigate, createBrowserRouter } from 'react-router-dom';
import { AppShell } from '@/components/layout';
import {
  AssessmentsPage,
  BodySystemsPage,
  CardiovascularSystemPage,
  DashboardPage,
  LearningCenterPage,
  LearningProgressPage,
  MuscularSystemPage,
  NotFoundPage,
  RespiratorySystemPage,
  SettingsPage,
  SkeletalSystemPage,
  StructureDetailsPage,
} from '@/pages';

const LazyAnatomyExplorerPage = lazy(
  () => import('@/pages/AnatomyExplorerPage'),
);

function ExplorerFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex h-[540px] flex-col items-center justify-center rounded-xl border border-line-subtle bg-surface p-8 text-center shadow-card"
    >
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-soft-blue-border border-t-medical-blue" />
      <p className="mt-3 font-display text-sm font-semibold text-ink-primary">
        Initializing 3D Anatomy Engine
      </p>
      <p className="mt-1 text-xs text-ink-secondary">
        Loading Three.js and WebGL workstation modules...
      </p>
    </div>
  );
}

export const appRouter = createBrowserRouter([
  {
    path: '/',
    element: <AppShell />,
    children: [
      {
        index: true,
        element: <Navigate to="/dashboard" replace />,
      },
      {
        path: 'dashboard',
        element: <DashboardPage />,
      },
      {
        path: 'explorer',
        element: (
          <Suspense fallback={<ExplorerFallback />}>
            <LazyAnatomyExplorerPage />
          </Suspense>
        ),
      },
      {
        path: 'explorer/structures/:structureId',
        element: <StructureDetailsPage />,
      },
      {
        path: 'systems',
        element: <BodySystemsPage />,
      },
      {
        path: 'systems/skeletal',
        element: <SkeletalSystemPage />,
      },
      {
        path: 'systems/muscular',
        element: <MuscularSystemPage />,
      },
      {
        path: 'systems/cardiovascular',
        element: <CardiovascularSystemPage />,
      },
      {
        path: 'systems/respiratory',
        element: <RespiratorySystemPage />,
      },
      {
        path: 'learning',
        element: <LearningCenterPage />,
      },
      {
        path: 'learning/progress',
        element: <LearningProgressPage />,
      },
      {
        path: 'assessments',
        element: <AssessmentsPage />,
      },
      {
        path: 'settings',
        element: <SettingsPage />,
      },
      {
        path: '*',
        element: <NotFoundPage />,
      },
    ],
  },
]);

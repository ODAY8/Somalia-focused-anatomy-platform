import { RouterProvider } from 'react-router-dom';
import { appRouter } from '@/app/router';
import { ErrorBoundary } from '@/components/ui';

export function App() {
  return (
    <ErrorBoundary
      title="Virtual Anatomy Lab encountered a fatal error"
      description="Please reload the page to restore the application workspace."
    >
      <RouterProvider router={appRouter} />
    </ErrorBoundary>
  );
}

export default App;

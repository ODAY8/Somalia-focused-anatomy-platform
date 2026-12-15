import { ArrowLeft, Compass } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button, EmptyState } from '@/components/ui';

export function NotFoundPage() {
  return (
    <div className="py-12">
      <EmptyState
        icon={<Compass className="h-5 w-5" />}
        title="Page Not Found"
        description="The requested route does not match an active Virtual Anatomy Lab module."
        meta="HTTP 404 · Client Router"
        action={
          <Link to="/dashboard">
            <Button
              variant="primary"
              size="sm"
              leftIcon={<ArrowLeft className="h-3.5 w-3.5" />}
            >
              Return to Dashboard
            </Button>
          </Link>
        }
      />
    </div>
  );
}

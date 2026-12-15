import { ArrowLeft, TrendingUp } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge, Button, Card, EmptyState, SectionHeader } from '@/components/ui';

const PLANNED_TRACKING = [
  'Per-system anatomical structure review tracking',
  'Physiology module completion milestones',
  'Practical assessment readiness indicators',
  'Authenticated student persistence via PostgreSQL & Supabase Auth',
] as const;

export function LearningProgressModule() {
  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="Learning Center · Analytics Boundary"
        title="Learning Progress"
        description="Dedicated student progress module prepared to synchronize curriculum mastery and assessment outcomes once backend persistence is enabled."
        badge={<Badge variant="info">Boundary Ready</Badge>}
        actions={
          <Link to="/learning">
            <Button
              variant="outline"
              size="sm"
              leftIcon={<ArrowLeft className="h-3.5 w-3.5" />}
            >
              Back to Learning Center
            </Button>
          </Link>
        }
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <EmptyState
            icon={<TrendingUp className="h-5 w-5" />}
            title="Student Telemetry Awaiting Backend Integration"
            description="Progress metrics are intentionally unpopulated during the foundation milestone. Once Supabase Auth and PostgreSQL tracking endpoints are connected, individual student mastery will render here."
            meta="Feature boundary: src/features/progress · Interface: LearningProgressRecord"
          />
        </div>

        <div className="lg:col-span-5">
          <Card className="space-y-3">
            <h2 className="font-display text-sm font-semibold text-ink-primary">
              Prepared Progress Dimensions
            </h2>
            <ul className="space-y-2">
              {PLANNED_TRACKING.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-2 text-xs text-ink-secondary"
                >
                  <span
                    className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-medical-blue"
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}

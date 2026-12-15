import { ArrowRight, BookOpen, TrendingUp } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge, Button, Card, EmptyState, SectionHeader } from '@/components/ui';
import type { SupportedLocale } from '@/types';

const SCHEMA_HIGHLIGHTS = [
  'Bilingual title & summary fields (English active, Somali ready)',
  'Structured learning objectives & physiological mechanism steps',
  'Direct structure ID references linking back to the 3D Anatomy Explorer',
  'Academic textbook and journal citation metadata',
] as const;

export function PhysiologyLearningModule({
  locale = 'en',
}: {
  readonly locale?: SupportedLocale;
}) {
  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="Learning Center · Physiology"
        title="Physiology Learning"
        description="Structured educational workspace designed to pair functional physiological mechanisms with 3D anatomical views in English and Somali."
        badge={<Badge variant="info">Schema Ready ({locale.toUpperCase()})</Badge>}
        actions={
          <Link to="/learning/progress">
            <Button
              variant="outline"
              size="sm"
              leftIcon={<TrendingUp className="h-3.5 w-3.5" />}
              rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
            >
              Learning Progress
            </Button>
          </Link>
        }
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <EmptyState
            icon={<BookOpen className="h-5 w-5" />}
            title="Curriculum Units Pending Faculty Ingestion"
            description="Physiology topics will be loaded from the FastAPI curriculum API once faculty-reviewed medical content is authored and verified."
            meta="Feature boundary: src/features/learning/physiology · Interface: PhysiologyTopic"
          />
        </div>

        <div className="lg:col-span-5">
          <Card className="space-y-3">
            <h2 className="font-display text-sm font-semibold text-ink-primary">
              Educational Content Model
            </h2>
            <ul className="space-y-2">
              {SCHEMA_HIGHLIGHTS.map((item) => (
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

import { ArrowLeft, BookOpenText } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge, Button, Card, EmptyState, SectionHeader } from '@/components/ui';
import { anatomyService } from '@/services';
import type { SupportedLocale } from '@/types';
import { AnatomyStructureInfo } from '../components';

export interface StructureDetailsModuleProps {
  readonly structureId: string;
  readonly locale?: SupportedLocale;
}

export function StructureDetailsModule({
  structureId,
  locale = 'en',
}: StructureDetailsModuleProps) {
  const structure = anatomyService.getStructureById(structureId);

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="Anatomy Structure Details"
        title="Clinical Structure Reference"
        description="Dedicated detail view prepared for deep-linking individual anatomical structures with bilingual explanations, TA2 terminology, relationships, and citations."
        badge={<Badge variant="neutral">ID: {structureId}</Badge>}
        actions={
          <Link to="/explorer">
            <Button
              variant="outline"
              size="sm"
              leftIcon={<ArrowLeft className="h-3.5 w-3.5" />}
            >
              Back to 3D Explorer
            </Button>
          </Link>
        }
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-7">
          {structure ? (
            <AnatomyStructureInfo structure={structure} locale={locale} />
          ) : (
            <EmptyState
              icon={<BookOpenText className="h-5 w-5" />}
              title="Structure Record Pending Ingestion"
              description="No verified anatomical record exists for this identifier yet. Records will be served from the PostgreSQL/FastAPI curriculum service after academic review."
              meta="Feature boundary: src/features/anatomy/structure-details"
            />
          )}
        </div>

        <div className="lg:col-span-5">
          <Card className="space-y-3">
            <h2 className="font-display text-sm font-semibold text-ink-primary">
              Prepared Content Contract
            </h2>
            <p className="text-xs leading-relaxed text-ink-secondary">
              Every record conforming to{' '}
              <code className="rounded bg-surface-subtle px-1 py-0.5 font-mono text-[11px] text-ink-primary">
                AnatomicalStructure
              </code>{' '}
              and{' '}
              <code className="rounded bg-surface-subtle px-1 py-0.5 font-mono text-[11px] text-ink-primary">
                StructureInformation
              </code>{' '}
              supports English (`en`) and future Somali (`so`) explanations,
              surface landmarks, functional roles, related structures, and
              peer-reviewed references.
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}

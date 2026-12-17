import { ArrowLeft, Box, Layers } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge, Button, Card, SectionHeader } from '@/components/ui';
import { getMuscularMappingAuditSummary } from '../../services/muscularMetadataService';
import type { SupportedLocale } from '@/types';

const AUDIT = getMuscularMappingAuditSummary();

const LIVE_CAPABILITIES = [
  `${AUDIT.totalRegisteredMeshes} individually selectable muscle & tendon meshes (63 paired anatomical regions)`,
  `${AUDIT.verifiedCanonicalRecords} verified anatomical profiles (${AUDIT.verifiedMeshCount} meshes) with origins, insertions, actions, innervation & clinical notes`,
  'Superficial, deep, and tendon layer visibility & opacity controls plus 18 muscle-group toggles',
  'Combined Skeletal + Muscular 3D overlay and one-click Related Bone navigation',
  'Muscle Action Learning module (9 biomechanical actions), 8 Guided Tracks, and progressive 3D Quizzes',
] as const;

export function MuscularSystemModule({
  locale = 'en',
}: {
  readonly locale?: SupportedLocale;
}) {
  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="Body System Module · Systema musculare"
        title={locale === 'so' ? 'Nidaamka Murqaha' : 'Muscular System'}
        description="Interactive 3D Z-Anatomy / BodyParts3D human muscular system featuring superficial and deep layering, verified origins/insertions, biomechanical actions, and cross-system bone attachments."
        badge={<Badge variant="success">3D Live · CC BY-SA 4.0</Badge>}
        actions={
          <>
            <Link to="/systems">
              <Button
                variant="outline"
                size="sm"
                leftIcon={<ArrowLeft className="h-3.5 w-3.5" />}
              >
                All Systems
              </Button>
            </Link>
            <Link to="/anatomy?system=all">
              <Button variant="outline" size="sm">
                Open Combined View
              </Button>
            </Link>
            <Link to="/anatomy?system=muscular">
              <Button
                variant="primary"
                size="sm"
                leftIcon={<Box className="h-3.5 w-3.5" />}
              >
                Launch 3D Muscular Lab
              </Button>
            </Link>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <Card className="space-y-4">
            <h2 className="font-display text-sm font-semibold text-ink-primary">
              Integrated Capabilities
            </h2>
            <ul className="space-y-2.5">
              {LIVE_CAPABILITIES.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-2.5 text-sm text-ink-secondary"
                >
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-medical-blue" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </Card>
        </div>

        <div className="lg:col-span-5">
          <Card className="space-y-3">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-medical-blue" aria-hidden="true" />
              <h2 className="font-display text-sm font-semibold text-ink-primary">
                Asset Telemetry
              </h2>
            </div>
            <dl className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-lg bg-surface-subtle p-2.5">
                <dt className="font-mono text-[10px] text-ink-muted">
                  Selectable Meshes
                </dt>
                <dd className="mt-1 font-display text-base font-semibold text-ink-primary">
                  {AUDIT.totalRegisteredMeshes}
                </dd>
              </div>
              <div className="rounded-lg bg-surface-subtle p-2.5">
                <dt className="font-mono text-[10px] text-ink-muted">
                  Verified Meshes
                </dt>
                <dd className="mt-1 font-display text-base font-semibold text-ink-primary">
                  {AUDIT.verifiedMeshCount}
                </dd>
              </div>
              <div className="rounded-lg bg-surface-subtle p-2.5">
                <dt className="font-mono text-[10px] text-ink-muted">
                  Superficial / Deep
                </dt>
                <dd className="mt-1 font-mono text-sm font-semibold text-ink-primary">
                  {AUDIT.superficialMeshCount} / {AUDIT.deepMeshCount}
                </dd>
              </div>
              <div className="rounded-lg bg-surface-subtle p-2.5">
                <dt className="font-mono text-[10px] text-ink-muted">
                  Pending Review
                </dt>
                <dd className="mt-1 font-display text-base font-semibold text-ink-primary">
                  {AUDIT.indexedPendingMeshCount}
                </dd>
              </div>
            </dl>
          </Card>
        </div>
      </div>
    </div>
  );
}

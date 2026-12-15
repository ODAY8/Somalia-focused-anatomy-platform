import { ArrowLeft, Box, Layers, ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge, Button, Card, EmptyState, SectionHeader } from '@/components/ui';
import { anatomyService } from '@/services';
import type { AnatomicalSystemId, SupportedLocale } from '@/types';
import { resolveLocalizedText } from '@/types';

export interface BodySystemWorkspaceProps {
  readonly systemId: AnatomicalSystemId;
  readonly featureDirectory: string;
  readonly plannedTopics: readonly string[];
  readonly locale?: SupportedLocale;
}

/**
 * Shared structural shell for dedicated body system modules.
 * Each body system owns its own feature directory and can diverge independently
 * as specialized clinical tools and licensed 3D assets are introduced.
 */
export function BodySystemWorkspace({
  systemId,
  featureDirectory,
  plannedTopics,
  locale = 'en',
}: BodySystemWorkspaceProps) {
  const system = anatomyService.getBodySystemById(systemId);
  const layers = anatomyService.getDefaultLayers(systemId);

  if (!system) {
    return null;
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow={`Body System Module · ${system.latinName}`}
        title={resolveLocalizedText(system.name, locale)}
        description={resolveLocalizedText(system.summary, locale)}
        badge={<Badge variant="info">Module Ready</Badge>}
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
            <Link to={`/explorer?system=${system.id}`}>
              <Button
                variant="primary"
                size="sm"
                leftIcon={<Box className="h-3.5 w-3.5" />}
              >
                Open in 3D Explorer
              </Button>
            </Link>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-7">
          <EmptyState
            icon={<ShieldAlert className="h-5 w-5" />}
            title="Awaiting Licensed 3D Model & Reviewed Curriculum Data"
            description={`No placeholder anatomy or unverified medical notes are displayed for the ${system.name.en}. This module boundary is wired to bind verified GLB/glTF layers and structured bilingual records in the next milestone.`}
            meta={`Feature boundary: ${featureDirectory}`}
          />
        </div>

        <div className="space-y-5 lg:col-span-5">
          <Card className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-medical-blue" aria-hidden="true" />
                <h2 className="font-display text-sm font-semibold text-ink-primary">
                  Prepared 3D Layer Slots
                </h2>
              </div>
              <span className="font-mono text-xs text-ink-muted">
                {layers.length} layers
              </span>
            </div>

            <div className="space-y-2">
              {layers.map((layer) => (
                <div
                  key={layer.id}
                  className="rounded-lg border border-line-subtle bg-surface-subtle/60 px-3 py-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-ink-primary">
                      {resolveLocalizedText(layer.name, locale)}
                    </p>
                    <span className="font-mono text-[10px] text-ink-muted">
                      depth {layer.depthOrder}
                    </span>
                  </div>
                  <p className="mt-0.5 font-mono text-[11px] text-ink-secondary">
                    meshGroupKey: {layer.meshGroupKey}
                  </p>
                </div>
              ))}
            </div>
          </Card>

          <Card className="space-y-3">
            <h2 className="font-display text-sm font-semibold text-ink-primary">
              Planned Curriculum Scope
            </h2>
            <ul className="space-y-2">
              {plannedTopics.map((topic) => (
                <li
                  key={topic}
                  className="flex items-start gap-2 text-xs text-ink-secondary"
                >
                  <span
                    className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-medical-blue"
                    aria-hidden="true"
                  />
                  <span>{topic}</span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}

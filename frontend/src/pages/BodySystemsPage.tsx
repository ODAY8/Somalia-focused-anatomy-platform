import { ArrowRight, Box, Layers } from 'lucide-react';
import { Link, useOutletContext } from 'react-router-dom';
import type { AppOutletContext } from '@/components/layout';
import { Badge, Button, Card, SectionHeader } from '@/components/ui';
import { anatomyService } from '@/services';
import { resolveLocalizedText } from '@/types';

export function BodySystemsPage() {
  const { locale } = useOutletContext<AppOutletContext>();
  const systems = anatomyService.getBodySystems();

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="Systemic Anatomy"
        title="Body Systems"
        description="Dedicated architectural modules for core human organ systems. Each system maintains its own isolated feature directory, layer bindings, and future bilingual curriculum scope."
        badge={<Badge variant="info">{systems.length} Core Modules</Badge>}
        actions={
          <Link to="/explorer">
            <Button
              variant="primary"
              size="sm"
              leftIcon={<Box className="h-3.5 w-3.5" />}
            >
              Open 3D Explorer
            </Button>
          </Link>
        }
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {systems.map((system) => (
          <Card
            key={system.id}
            className="flex flex-col justify-between gap-5 transition-colors hover:border-line-default"
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-xs italic text-ink-muted">
                    {system.latinName}
                  </p>
                  <h2 className="mt-0.5 font-display text-lg font-semibold text-ink-primary">
                    {resolveLocalizedText(system.name, locale)}
                  </h2>
                </div>
                <Badge variant="neutral">Awaiting 3D Asset</Badge>
              </div>

              <p className="text-sm leading-relaxed text-ink-secondary">
                {resolveLocalizedText(system.summary, locale)}
              </p>

              <div className="flex items-center gap-2 text-xs text-ink-muted">
                <Layers className="h-3.5 w-3.5 text-medical-blue" aria-hidden="true" />
                <span>{system.layerIds.length} anatomical layer slots registered</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line-subtle pt-4">
              <Link to={`/explorer?system=${system.id}`}>
                <Button variant="ghost" size="sm">
                  Filter in 3D Stage
                </Button>
              </Link>
              <Link to={system.moduleRoute}>
                <Button
                  variant="secondary"
                  size="sm"
                  rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                >
                  Open Module
                </Button>
              </Link>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

import { ArrowRight, Box, Database, Globe2, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ModuleBoundaryCard } from '@/components/layout';
import { Badge, Button, Card, SectionHeader } from '@/components/ui';
import { PLANNED_BACKEND_SERVICES, contentService } from '@/services';
import type { SupportedLocale } from '@/types';

export interface DashboardOverviewProps {
  readonly locale?: SupportedLocale;
}

/**
 * Foundation entry point for the Dashboard module.
 * Presents platform architecture readiness and links all 10 prepared module boundaries
 * without fabricating student metrics or mock medical data.
 */
export function DashboardOverview({ locale = 'en' }: DashboardOverviewProps) {
  const modules = contentService.getPlatformModules();

  return (
    <div className="space-y-8">
      <SectionHeader
        eyebrow="Virtual Anatomy Lab · Medical Education Platform"
        title="Platform Foundation Overview"
        description="Modular frontend architecture engineered for interactive 3D human anatomy visualization, bilingual English and Somali curriculum content, and future FastAPI/PostgreSQL integration."
        badge={<Badge variant="info">Milestone 01 · Foundation</Badge>}
        actions={
          <>
            <Link to="/systems">
              <Button variant="outline" size="md">
                Explore Body Systems
              </Button>
            </Link>
            <Link to="/explorer">
              <Button
                variant="primary"
                size="md"
                leftIcon={<Box className="h-4 w-4" />}
                rightIcon={<ArrowRight className="h-4 w-4" />}
              >
                Open 3D Explorer
              </Button>
            </Link>
          </>
        }
      />

      {/* Architectural Readiness Summary */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card className="space-y-2.5">
          <div className="flex items-center gap-2 text-medical-blue">
            <Box className="h-4 w-4" aria-hidden="true" />
            <span className="font-mono text-xs font-medium uppercase tracking-wider">
              3D Anatomy Engine
            </span>
          </div>
          <p className="font-display text-base font-semibold text-ink-primary">
            GLB/glTF Pipeline Ready
          </p>
          <p className="text-xs leading-relaxed text-ink-secondary">
            React Three Fiber viewport, anatomical camera presets, system filter,
            and layer manager are initialized and awaiting licensed 3D assets.
          </p>
        </Card>

        <Card className="space-y-2.5">
          <div className="flex items-center gap-2 text-medical-blue">
            <Globe2 className="h-4 w-4" aria-hidden="true" />
            <span className="font-mono text-xs font-medium uppercase tracking-wider">
              Bilingual Schema
            </span>
          </div>
          <p className="font-display text-base font-semibold text-ink-primary">
            English &amp; Somali Ready
          </p>
          <p className="text-xs leading-relaxed text-ink-secondary">
            Structured educational interfaces support Terminologia Anatomica
            codes, English explanations, and future Somali translations.
          </p>
        </Card>

        <Card className="space-y-2.5">
          <div className="flex items-center gap-2 text-medical-blue">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            <span className="font-mono text-xs font-medium uppercase tracking-wider">
              Scientific Integrity
            </span>
          </div>
          <p className="font-display text-base font-semibold text-ink-primary">
            Zero Placeholder Anatomy
          </p>
          <p className="text-xs leading-relaxed text-ink-secondary">
            No simulated anatomical meshes or invented clinical notes are
            bundled. Verified datasets and faculty content plug in cleanly next.
          </p>
        </Card>
      </div>

      {/* 10 Prepared Application Modules */}
      <section aria-labelledby="modules-heading" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2
              id="modules-heading"
              className="font-display text-lg font-semibold text-ink-primary"
            >
              Prepared Application Modules ({modules.length})
            </h2>
            <p className="text-sm text-ink-secondary">
              Each module owns an isolated feature directory and typed boundary ready for iterative development.
            </p>
          </div>
          <span className="font-mono text-xs text-ink-muted">
            frontend/src/features/*
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {modules.map((module) => (
            <ModuleBoundaryCard
              key={module.id}
              module={module}
              locale={locale}
            />
          ))}
        </div>
      </section>

      {/* Planned Backend Integration Boundaries */}
      <section aria-labelledby="backend-heading" className="space-y-3">
        <div className="flex items-center gap-2">
          <Database className="h-4 w-4 text-medical-blue" aria-hidden="true" />
          <h2
            id="backend-heading"
            className="font-display text-base font-semibold text-ink-primary"
          >
            Prepared Backend Integration Contracts
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {PLANNED_BACKEND_SERVICES.map((service) => (
            <Card key={service.serviceName} padding="sm" className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold text-ink-primary">
                  {service.serviceName}
                </p>
                <Badge variant="neutral">Standby</Badge>
              </div>
              <p className="text-xs text-ink-secondary">{service.targetStack}</p>
              <p className="font-mono text-[11px] text-ink-muted">
                {service.endpointPrefix}
              </p>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}

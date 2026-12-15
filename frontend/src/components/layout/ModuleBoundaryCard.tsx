import { ArrowRight, FolderGit2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge, Card } from '@/components/ui';
import type { PlatformModuleDescriptor, SupportedLocale } from '@/types';
import { resolveLocalizedText } from '@/types';

export interface ModuleBoundaryCardProps {
  readonly module: PlatformModuleDescriptor;
  readonly locale?: SupportedLocale;
}

const CATEGORY_LABELS: Record<PlatformModuleDescriptor['category'], string> = {
  core: 'Core Module',
  'body-system': 'Body System',
  learning: 'Learning',
  assessment: 'Assessment',
};

export function ModuleBoundaryCard({
  module,
  locale = 'en',
}: ModuleBoundaryCardProps) {
  const isParameterizedRoute = module.route.includes(':');
  const targetRoute = isParameterizedRoute
    ? module.route.replace(':structureId', 'preview')
    : module.route;

  return (
    <Card className="flex h-full flex-col justify-between transition-colors duration-150 hover:border-line-default">
      <div>
        <div className="flex items-start justify-between gap-2">
          <Badge variant={module.category === 'body-system' ? 'info' : 'neutral'}>
            {CATEGORY_LABELS[module.category]}
          </Badge>
          <span className="font-mono text-[11px] text-ink-muted">
            {module.status === 'foundation-ready' ? 'Ready' : 'Planned'}
          </span>
        </div>

        <h3 className="mt-3 font-display text-base font-semibold text-ink-primary">
          {resolveLocalizedText(module.title, locale)}
        </h3>
        <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">
          {resolveLocalizedText(module.description, locale)}
        </p>

        <ul className="mt-4 space-y-1.5 border-t border-line-subtle pt-3">
          {module.plannedCapabilities.map((capability) => (
            <li
              key={capability}
              className="flex items-start gap-2 text-xs text-ink-secondary"
            >
              <span
                className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-medical-blue"
                aria-hidden="true"
              />
              <span>{capability}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 border-t border-line-subtle pt-3">
        <span className="inline-flex min-w-0 items-center gap-1.5 truncate font-mono text-[11px] text-ink-muted">
          <FolderGit2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate">{module.featureDirectory}</span>
        </span>
        <Link
          to={targetRoute}
          className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-medical-blue transition-colors hover:text-medical-blue-hover"
        >
          <span>Open</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>
    </Card>
  );
}

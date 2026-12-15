import { Layers } from 'lucide-react';
import { Card } from '@/components/ui';
import type {
  AnatomicalSystem,
  AnatomicalSystemId,
  SupportedLocale,
} from '@/types';
import { resolveLocalizedText } from '@/types';

export interface BodySystemSelectorProps {
  readonly systems: readonly AnatomicalSystem[];
  readonly activeSystemId: AnatomicalSystemId | 'all';
  readonly locale?: SupportedLocale;
  readonly onSelectSystem: (systemId: AnatomicalSystemId | 'all') => void;
}

export function BodySystemSelector({
  systems,
  activeSystemId,
  locale = 'en',
  onSelectSystem,
}: BodySystemSelectorProps) {
  return (
    <Card padding="sm" className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Layers className="h-4 w-4 text-medical-blue" aria-hidden="true" />
          <h2 className="font-display text-sm font-semibold text-ink-primary">
            Body Systems
          </h2>
        </div>
        <span className="font-mono text-[11px] text-ink-muted">
          {systems.length} Core
        </span>
      </div>

      <div className="space-y-1.5" role="listbox" aria-label="Anatomical system filter">
        <button
          type="button"
          role="option"
          aria-selected={activeSystemId === 'all'}
          onClick={() => onSelectSystem('all')}
          className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-xs font-medium transition-colors ${
            activeSystemId === 'all'
              ? 'border-soft-blue-border bg-soft-blue text-medical-blue'
              : 'border-transparent bg-surface-subtle/70 text-ink-primary hover:bg-surface-subtle'
          }`}
        >
          <span>All Prepared Systems</span>
          <span className="font-mono text-[10px] uppercase opacity-75">
            Full Scope
          </span>
        </button>

        {systems.map((system) => {
          const isSelected = activeSystemId === system.id;
          return (
            <button
              key={system.id}
              type="button"
              role="option"
              aria-selected={isSelected}
              onClick={() => onSelectSystem(system.id)}
              className={`flex w-full flex-col rounded-lg border px-3 py-2 text-left transition-colors ${
                isSelected
                  ? 'border-soft-blue-border bg-soft-blue text-medical-blue'
                  : 'border-line-subtle/70 bg-surface text-ink-primary hover:border-line-default hover:bg-surface-subtle/60'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold">
                  {resolveLocalizedText(system.name, locale)}
                </span>
                <span className="font-mono text-[10px] text-ink-muted">
                  {system.layerIds.length} layers
                </span>
              </div>
              <span className="mt-0.5 font-mono text-[11px] italic text-ink-secondary">
                {system.latinName}
              </span>
            </button>
          );
        })}
      </div>
    </Card>
  );
}

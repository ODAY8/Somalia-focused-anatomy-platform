import { Eye, EyeOff, SlidersHorizontal } from 'lucide-react';
import { Card } from '@/components/ui';
import type { AnatomicalLayer, SupportedLocale } from '@/types';
import { resolveLocalizedText } from '@/types';

export interface AnatomyLayerManagerProps {
  readonly layers: readonly AnatomicalLayer[];
  readonly locale?: SupportedLocale;
  readonly onToggleVisibility: (layerId: string) => void;
  readonly onChangeOpacity: (layerId: string, opacity: number) => void;
  readonly onShowAll: () => void;
  readonly onHideAll: () => void;
}

export function AnatomyLayerManager({
  layers,
  locale = 'en',
  onToggleVisibility,
  onChangeOpacity,
  onShowAll,
  onHideAll,
}: AnatomyLayerManagerProps) {
  const visibleCount = layers.filter((layer) => layer.visible).length;

  return (
    <Card padding="sm" className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <SlidersHorizontal
            className="h-4 w-4 text-medical-blue"
            aria-hidden="true"
          />
          <h2 className="font-display text-sm font-semibold text-ink-primary">
            Layer Manager
          </h2>
        </div>
        <span className="font-mono text-[11px] text-ink-muted">
          {visibleCount}/{layers.length} visible
        </span>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onShowAll}
          className="flex-1 rounded-md border border-line-subtle bg-surface-subtle px-2.5 py-1 text-xs font-medium text-ink-secondary transition-colors hover:border-line-default hover:text-ink-primary"
        >
          Show All
        </button>
        <button
          type="button"
          onClick={onHideAll}
          className="flex-1 rounded-md border border-line-subtle bg-surface-subtle px-2.5 py-1 text-xs font-medium text-ink-secondary transition-colors hover:border-line-default hover:text-ink-primary"
        >
          Hide All
        </button>
      </div>

      <div className="max-h-72 space-y-2 overflow-y-auto pr-0.5">
        {layers.map((layer) => (
          <div
            key={layer.id}
            className={`rounded-lg border p-2.5 transition-colors ${
              layer.visible
                ? 'border-line-subtle bg-surface'
                : 'border-line-subtle/60 bg-surface-subtle/50 opacity-75'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-xs font-medium text-ink-primary">
                  {resolveLocalizedText(layer.name, locale)}
                </p>
                <p className="truncate font-mono text-[10px] text-ink-muted">
                  mesh: {layer.meshGroupKey}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onToggleVisibility(layer.id)}
                aria-label={
                  layer.visible
                    ? `Hide ${resolveLocalizedText(layer.name, locale)}`
                    : `Show ${resolveLocalizedText(layer.name, locale)}`
                }
                aria-pressed={layer.visible}
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md border transition-colors ${
                  layer.visible
                    ? 'border-soft-blue-border bg-soft-blue text-medical-blue'
                    : 'border-line-subtle bg-surface text-ink-muted hover:text-ink-primary'
                }`}
              >
                {layer.visible ? (
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </button>
            </div>

            <div className="mt-2 flex items-center gap-2">
              <label
                htmlFor={`opacity-${layer.id}`}
                className="font-mono text-[10px] text-ink-muted"
              >
                Opacity
              </label>
              <input
                id={`opacity-${layer.id}`}
                type="range"
                min={10}
                max={100}
                step={5}
                disabled={!layer.visible}
                value={Math.round(layer.opacity * 100)}
                onChange={(event) =>
                  onChangeOpacity(layer.id, Number(event.target.value) / 100)
                }
                className="h-1.5 flex-1 accent-medical-blue"
              />
              <span className="w-8 text-right font-mono text-[10px] text-ink-secondary">
                {Math.round(layer.opacity * 100)}%
              </span>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

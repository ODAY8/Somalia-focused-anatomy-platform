import { BookMarked, FileText, Info, MapPin } from 'lucide-react';
import { Badge, Card } from '@/components/ui';
import type { AnatomicalStructure, SupportedLocale } from '@/types';
import { resolveLocalizedList, resolveLocalizedText } from '@/types';

export interface AnatomyStructureInfoProps {
  readonly structure: AnatomicalStructure | null;
  readonly locale?: SupportedLocale;
}

const SCHEMA_FIELDS = [
  'Anatomical Name (EN / SO) & Latin TA2 Code',
  'Body Region, Laterality & Surface Landmarks',
  'Primary Physiological Functions',
  'Related Anatomical Structures',
  'Reviewed Textbook & Academic Citations',
] as const;

export function AnatomyStructureInfo({
  structure,
  locale = 'en',
}: AnatomyStructureInfoProps) {
  if (!structure) {
    return (
      <Card padding="sm" className="space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Info className="h-4 w-4 text-medical-blue" aria-hidden="true" />
            <h2 className="font-display text-sm font-semibold text-ink-primary">
              Structure Inspector
            </h2>
          </div>
          <Badge variant="neutral">Standby</Badge>
        </div>

        <div className="rounded-lg border border-dashed border-line-default bg-surface-subtle/60 p-3.5">
          <p className="text-xs font-medium text-ink-primary">
            No anatomical structure selected
          </p>
          <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
            Once licensed GLB/glTF anatomy models and faculty-verified medical
            records are connected, clicking any mesh in the 3D scene populates
            this clinical reference panel.
          </p>
        </div>

        <div className="space-y-2">
          <p className="font-mono text-[10px] font-medium uppercase tracking-wider text-ink-muted">
            Bound Metadata Schema ({locale.toUpperCase()})
          </p>
          <ul className="space-y-1.5">
            {SCHEMA_FIELDS.map((field) => (
              <li
                key={field}
                className="flex items-start gap-2 text-xs text-ink-secondary"
              >
                <span
                  className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-medical-blue/70"
                  aria-hidden="true"
                />
                <span>{field}</span>
              </li>
            ))}
          </ul>
        </div>
      </Card>
    );
  }

  const info = structure.information;

  return (
    <Card padding="sm" className="space-y-4">
      <div className="space-y-1.5 border-b border-line-subtle pb-3">
        <div className="flex items-center justify-between gap-2">
          <Badge variant="info">{structure.systemId}</Badge>
          {structure.terminology.terminologiaAnatomicaCode ? (
            <span className="font-mono text-[11px] text-ink-muted">
              TA2: {structure.terminology.terminologiaAnatomicaCode}
            </span>
          ) : null}
        </div>
        <h2 className="font-display text-base font-semibold text-ink-primary">
          {resolveLocalizedText(structure.terminology.preferredName, locale)}
        </h2>
        <p className="font-mono text-xs italic text-ink-secondary">
          {structure.terminology.latinName}
        </p>
      </div>

      <div className="space-y-2 text-xs">
        <div className="flex items-center gap-1.5 font-medium text-ink-primary">
          <MapPin className="h-3.5 w-3.5 text-medical-blue" aria-hidden="true" />
          <span>Anatomical Location</span>
        </div>
        <p className="text-ink-secondary">
          Region: <span className="font-medium text-ink-primary">{structure.location.region}</span>{' '}
          &middot; Laterality:{' '}
          <span className="font-medium text-ink-primary">{structure.location.laterality}</span>
        </p>
      </div>

      {info ? (
        <>
          <div className="space-y-1.5 text-xs">
            <div className="flex items-center gap-1.5 font-medium text-ink-primary">
              <FileText
                className="h-3.5 w-3.5 text-medical-blue"
                aria-hidden="true"
              />
              <span>Educational Description</span>
            </div>
            <p className="leading-relaxed text-ink-secondary">
              {resolveLocalizedText(info.educationalDescription, locale)}
            </p>
          </div>

          {resolveLocalizedList(info.functions, locale).length > 0 ? (
            <div className="space-y-1.5 text-xs">
              <p className="font-medium text-ink-primary">Functions</p>
              <ul className="space-y-1 text-ink-secondary">
                {resolveLocalizedList(info.functions, locale).map((fn) => (
                  <li key={fn} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-medical-blue" />
                    <span>{fn}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {info.references.length > 0 ? (
            <div className="space-y-1.5 border-t border-line-subtle pt-3 text-xs">
              <div className="flex items-center gap-1.5 font-medium text-ink-primary">
                <BookMarked
                  className="h-3.5 w-3.5 text-medical-blue"
                  aria-hidden="true"
                />
                <span>Academic References</span>
              </div>
              <ul className="space-y-1 text-[11px] text-ink-secondary">
                {info.references.map((ref) => (
                  <li key={ref.id}>
                    {ref.title}
                    {ref.edition ? ` (${ref.edition})` : ''}
                    {ref.year ? `, ${ref.year}` : ''}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </>
      ) : null}
    </Card>
  );
}

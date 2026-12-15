import type { SupportedLocale } from '@/types';
import { BodySystemWorkspace } from '../BodySystemWorkspace';

const PLANNED_TOPICS = [
  'Cardiac chamber, valve, and great vessel layer controls',
  'Systemic arterial and venous pathway inspection',
  'Cross-links between vascular structures and hemodynamic physiology',
  'Reviewed references with English and Somali annotations',
] as const;

export function CardiovascularSystemModule({
  locale = 'en',
}: {
  readonly locale?: SupportedLocale;
}) {
  return (
    <BodySystemWorkspace
      systemId="cardiovascular"
      featureDirectory="src/features/anatomy/systems/cardiovascular"
      plannedTopics={PLANNED_TOPICS}
      locale={locale}
    />
  );
}

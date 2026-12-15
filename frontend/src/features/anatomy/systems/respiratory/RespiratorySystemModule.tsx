import type { SupportedLocale } from '@/types';
import { BodySystemWorkspace } from '../BodySystemWorkspace';

const PLANNED_TOPICS = [
  'Upper and lower conducting airway layer filtering',
  'Pulmonary lobes, fissures, and pleural cavity relations',
  'Bronchopulmonary segment structure reference records',
  'Physiology linkage for gas exchange and ventilation mechanics',
] as const;

export function RespiratorySystemModule({
  locale = 'en',
}: {
  readonly locale?: SupportedLocale;
}) {
  return (
    <BodySystemWorkspace
      systemId="respiratory"
      featureDirectory="src/features/anatomy/systems/respiratory"
      plannedTopics={PLANNED_TOPICS}
      locale={locale}
    />
  );
}

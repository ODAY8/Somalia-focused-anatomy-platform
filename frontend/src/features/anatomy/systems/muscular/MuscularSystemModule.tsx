import type { SupportedLocale } from '@/types';
import { BodySystemWorkspace } from '../BodySystemWorkspace';

const PLANNED_TOPICS = [
  'Superficial-to-deep muscle layer dissection presets',
  'Structured origin, insertion, innervation, and blood supply records',
  'Functional muscle group filtering and biomechanical references',
  'English and Somali educational descriptions',
] as const;

export function MuscularSystemModule({
  locale = 'en',
}: {
  readonly locale?: SupportedLocale;
}) {
  return (
    <BodySystemWorkspace
      systemId="muscular"
      featureDirectory="src/features/anatomy/systems/muscular"
      plannedTopics={PLANNED_TOPICS}
      locale={locale}
    />
  );
}

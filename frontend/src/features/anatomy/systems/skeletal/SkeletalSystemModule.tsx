import type { SupportedLocale } from '@/types';
import { BodySystemWorkspace } from '../BodySystemWorkspace';

const PLANNED_TOPICS = [
  'Axial and appendicular skeletal layer isolation in 3D',
  'Terminologia Anatomica (TA2) osteology indexing and landmarks',
  'Joint articulation and ligamentous relationship mapping',
  'English and Somali anatomical terminology sheets',
] as const;

export function SkeletalSystemModule({
  locale = 'en',
}: {
  readonly locale?: SupportedLocale;
}) {
  return (
    <BodySystemWorkspace
      systemId="skeletal"
      featureDirectory="src/features/anatomy/systems/skeletal"
      plannedTopics={PLANNED_TOPICS}
      locale={locale}
    />
  );
}

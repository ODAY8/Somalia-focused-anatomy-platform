import { useOutletContext, useParams } from 'react-router-dom';
import type { AppOutletContext } from '@/components/layout';
import { StructureDetailsModule } from '@/features/anatomy/structure-details';

export function StructureDetailsPage() {
  const { locale } = useOutletContext<AppOutletContext>();
  const { structureId = 'unassigned' } = useParams<{ structureId: string }>();

  return <StructureDetailsModule structureId={structureId} locale={locale} />;
}

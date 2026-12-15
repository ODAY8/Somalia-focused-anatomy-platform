import { useOutletContext, useSearchParams } from 'react-router-dom';
import type { AppOutletContext } from '@/components/layout';
import { AnatomyExplorerModule } from '@/features/anatomy/explorer';
import type { AnatomicalSystemId } from '@/types';

const VALID_SYSTEM_IDS: ReadonlySet<string> = new Set([
  'skeletal',
  'muscular',
  'cardiovascular',
  'respiratory',
]);

export function AnatomyExplorerPage() {
  const { locale } = useOutletContext<AppOutletContext>();
  const [searchParams] = useSearchParams();
  const requestedSystem = searchParams.get('system');

  const initialSystemId: AnatomicalSystemId | 'all' =
    requestedSystem && VALID_SYSTEM_IDS.has(requestedSystem)
      ? (requestedSystem as AnatomicalSystemId)
      : 'all';

  return (
    <AnatomyExplorerModule
      initialSystemId={initialSystemId}
      locale={locale}
    />
  );
}

export default AnatomyExplorerPage;

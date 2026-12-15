import { useOutletContext } from 'react-router-dom';
import type { AppOutletContext } from '@/components/layout';
import { PhysiologyLearningModule } from '@/features/learning';

export function LearningCenterPage() {
  const { locale } = useOutletContext<AppOutletContext>();
  return <PhysiologyLearningModule locale={locale} />;
}

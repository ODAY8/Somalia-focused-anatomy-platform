import { useOutletContext } from 'react-router-dom';
import type { AppOutletContext } from '@/components/layout';
import { DashboardOverview } from '@/features/dashboard';

export function DashboardPage() {
  const { locale } = useOutletContext<AppOutletContext>();
  return <DashboardOverview locale={locale} />;
}

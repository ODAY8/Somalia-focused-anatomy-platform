import { useOutletContext } from 'react-router-dom';
import type { AppOutletContext } from '@/components/layout';
import {
  CardiovascularSystemModule,
  MuscularSystemModule,
  RespiratorySystemModule,
  SkeletalSystemModule,
} from '@/features/anatomy/systems';

export function SkeletalSystemPage() {
  const { locale } = useOutletContext<AppOutletContext>();
  return <SkeletalSystemModule locale={locale} />;
}

export function MuscularSystemPage() {
  const { locale } = useOutletContext<AppOutletContext>();
  return <MuscularSystemModule locale={locale} />;
}

export function CardiovascularSystemPage() {
  const { locale } = useOutletContext<AppOutletContext>();
  return <CardiovascularSystemModule locale={locale} />;
}

export function RespiratorySystemPage() {
  const { locale } = useOutletContext<AppOutletContext>();
  return <RespiratorySystemModule locale={locale} />;
}

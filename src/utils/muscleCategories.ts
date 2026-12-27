export type MuscleSubcategory =
  | 'muscle'
  | 'tendon_aponeurosis'
  | 'fascia_retinaculum'
  | 'tendon_sheath'
  | 'bursa';

export interface MuscleSubcategoryConfig {
  key: MuscleSubcategory;
  label: string;
  shortLabel: string;
  count: number;
}

export const MUSCLE_SUBCATEGORIES: MuscleSubcategoryConfig[] = [
  { key: 'muscle', label: 'Muscle / Muscle Head', shortLabel: 'Muscles', count: 470 },
  { key: 'tendon_aponeurosis', label: 'Tendon / Aponeurosis', shortLabel: 'Tendons', count: 22 },
  { key: 'fascia_retinaculum', label: 'Fascia / Retinaculum', shortLabel: 'Fasciae', count: 49 },
  { key: 'tendon_sheath', label: 'Tendon Sheath', shortLabel: 'Sheaths', count: 40 },
  { key: 'bursa', label: 'Bursa', shortLabel: 'Bursae', count: 78 },
];

export const MUSCLE_SUBCATEGORY_MAP: Record<MuscleSubcategory, MuscleSubcategoryConfig> =
  MUSCLE_SUBCATEGORIES.reduce(
    (acc, item) => {
      acc[item.key] = item;
      return acc;
    },
    {} as Record<MuscleSubcategory, MuscleSubcategoryConfig>
  );

export const INITIAL_MUSCLE_SUBCATEGORY_VISIBILITY: Record<MuscleSubcategory, boolean> = {
  muscle: true,
  tendon_aponeurosis: true,
  fascia_retinaculum: true,
  tendon_sheath: true,
  bursa: true,
};

export function classifyMuscularStructure(name: string): MuscleSubcategory {
  const low = name.toLowerCase();
  if (low.includes('tensor fasciae latae')) return 'muscle';
  if (low.includes('bursa') || low.includes('bursae')) return 'bursa';
  if (
    low.includes('synovial sheath') ||
    low.includes('fibrous sheath') ||
    low.includes('tendon sheath') ||
    low.includes('sheath of')
  ) {
    return 'tendon_sheath';
  }
  if (
    low.includes('fascia') ||
    low.includes('retinaculum') ||
    low.includes('tract') ||
    low.includes('septum') ||
    low.includes('septal') ||
    low.includes('membrane') ||
    low.includes('linea alba') ||
    low.includes('sheath')
  ) {
    return 'fascia_retinaculum';
  }
  if (
    low.includes('tendon') ||
    low.includes('aponeurosis') ||
    low.includes('aponeurotic') ||
    low.includes('raphe') ||
    low.includes('tendinous') ||
    low.includes('ligament') ||
    low.includes('chiasm') ||
    low.includes('vincula')
  ) {
    return 'tendon_aponeurosis';
  }
  return 'muscle';
}

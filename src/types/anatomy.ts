export type SystemKey = 'skin' | 'skeleton' | 'muscles' | 'organs' | 'nerves' | 'vessels';
export type SystemLayer = SystemKey;

export type Gender = 'male' | 'female';

export interface AnatomyStructure {
  id: string;
  name: string;
  englishName: string;
  latinTerm: string;
  ta2Id?: string;
  system: SystemKey;
  systemLabel: string;
  side: 'Left' | 'Right' | 'Midline';
  definition: string;
  center: [number, number, number];
}

export interface AnatomyBounds {
  min: [number, number, number];
  max: [number, number, number];
  center: [number, number, number];
  size: [number, number, number];
}

export interface AnatomyDatabase {
  bounds: AnatomyBounds;
  stats: {
    totalStructures: number;
    withDefinitions: number;
    withExplicitLatin: number;
    ta2Source: string;
  };
  structures: Record<string, AnatomyStructure>;
}

export interface SystemConfig {
  key: SystemKey;
  label: string;
  shortLabel: string;
  color: string;
  badgeBg: string;
  badgeText: string;
  defaultVisible: boolean;
  defaultOpacity: number;
}

export const SYSTEM_CONFIGS: SystemConfig[] = [
  {
    key: 'skin',
    label: 'Integumentary System (Skin)',
    shortLabel: 'Skin',
    color: '#f5c2a8',
    badgeBg: 'bg-orange-300/15 border-orange-300/30',
    badgeText: 'text-orange-200',
    defaultVisible: true,
    defaultOpacity: 0.25,
  },
  {
    key: 'skeleton',
    label: 'Skeletal System',
    shortLabel: 'Skeleton',
    color: '#e2e8f0',
    badgeBg: 'bg-slate-400/15 border-slate-400/30',
    badgeText: 'text-slate-200',
    defaultVisible: true,
    defaultOpacity: 1,
  },
  {
    key: 'muscles',
    label: 'Muscular System',
    shortLabel: 'Muscles',
    color: '#ef4444',
    badgeBg: 'bg-red-500/15 border-red-500/30',
    badgeText: 'text-red-300',
    defaultVisible: true,
    defaultOpacity: 0.85,
  },
  {
    key: 'organs',
    label: 'Visceral Systems',
    shortLabel: 'Organs',
    color: '#f59e0b',
    badgeBg: 'bg-amber-500/15 border-amber-500/30',
    badgeText: 'text-amber-300',
    defaultVisible: true,
    defaultOpacity: 1,
  },
  {
    key: 'nerves',
    label: 'Nervous System',
    shortLabel: 'Nerves',
    color: '#facc15',
    badgeBg: 'bg-yellow-400/15 border-yellow-400/30',
    badgeText: 'text-yellow-300',
    defaultVisible: false,
    defaultOpacity: 1,
  },
  {
    key: 'vessels',
    label: 'Cardiovascular System',
    shortLabel: 'Vessels',
    color: '#3b82f6',
    badgeBg: 'bg-blue-500/15 border-blue-500/30',
    badgeText: 'text-blue-300',
    defaultVisible: false,
    defaultOpacity: 1,
  },
];

export const SYSTEM_MAP: Record<SystemKey, SystemConfig> = SYSTEM_CONFIGS.reduce(
  (acc, item) => {
    acc[item.key] = item;
    return acc;
  },
  {} as Record<SystemKey, SystemConfig>
);

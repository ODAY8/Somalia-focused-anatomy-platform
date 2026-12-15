import type { NavigationItem } from '@/types';

export const PRIMARY_NAVIGATION: readonly NavigationItem[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    path: '/dashboard',
    icon: 'dashboard',
    description: 'Platform overview and module directory',
    section: 'primary',
  },
  {
    id: 'explorer',
    label: 'Anatomy Explorer',
    shortLabel: '3D Explorer',
    path: '/explorer',
    icon: 'explorer',
    description: 'Interactive 3D anatomical viewport foundation',
    section: 'primary',
  },
  {
    id: 'systems',
    label: 'Body Systems',
    path: '/systems',
    icon: 'systems',
    description: 'Skeletal, muscular, cardiovascular, and respiratory modules',
    section: 'primary',
  },
  {
    id: 'learning',
    label: 'Learning Center',
    path: '/learning',
    icon: 'learning',
    description: 'Physiology curriculum and learning progress architecture',
    section: 'primary',
  },
  {
    id: 'assessments',
    label: 'Assessments',
    path: '/assessments',
    icon: 'assessments',
    description: 'Practical identification and anatomy assessment workspace',
    section: 'primary',
  },
  {
    id: 'settings',
    label: 'Settings',
    path: '/settings',
    icon: 'settings',
    description: 'Language preferences, display defaults, and platform configuration',
    section: 'workspace',
  },
] as const;

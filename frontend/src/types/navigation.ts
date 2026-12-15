export type NavigationIconKey =
  | 'dashboard'
  | 'explorer'
  | 'systems'
  | 'learning'
  | 'assessments'
  | 'settings';

export interface NavigationItem {
  readonly id: string;
  readonly label: string;
  readonly shortLabel?: string;
  readonly path: string;
  readonly icon: NavigationIconKey;
  readonly description: string;
  readonly section: 'primary' | 'workspace';
}

export interface BreadcrumbItem {
  readonly label: string;
  readonly path?: string;
}

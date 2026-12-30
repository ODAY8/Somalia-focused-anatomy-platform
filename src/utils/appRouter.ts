export type AppRouteKey =
  | 'landing'
  | 'home'
  | 'anatomy_lab'
  | 'learning'
  | 'assessments'
  | 'account'
  | 'sign_in'
  | 'register'
  | 'not_found';

export const APP_ROUTE_PATHS: Record<Exclude<AppRouteKey, 'not_found'>, string> = {
  landing: '/',
  home: '/app',
  anatomy_lab: '/anatomy-lab',
  learning: '/learning',
  assessments: '/assessments',
  account: '/account',
  sign_in: '/sign-in',
  register: '/register',
};

export const APP_ROUTE_CHANGE_EVENT = 'val:routechange';

export function resolveRouteFromPath(pathname: string): AppRouteKey {
  const clean = (pathname || '/').replace(/\/+$/, '') || '/';
  switch (clean) {
    case '/':
      return 'landing';
    case '/app':
      return 'home';
    case '/anatomy-lab':
      return 'anatomy_lab';
    case '/learning':
      return 'learning';
    case '/assessments':
      return 'assessments';
    case '/account':
      return 'account';
    case '/sign-in':
      return 'sign_in';
    case '/register':
      return 'register';
    default:
      return 'not_found';
  }
}

export function isWorkspaceRoute(route: AppRouteKey): boolean {
  return route !== 'landing' && route !== 'not_found';
}

export function getCurrentAppRoute(): AppRouteKey {
  if (typeof window === 'undefined') return 'landing';
  return resolveRouteFromPath(window.location.pathname);
}

export function navigateToRoute(route: Exclude<AppRouteKey, 'not_found'>): void {
  if (typeof window === 'undefined' || !window.history) return;
  const targetPath = APP_ROUTE_PATHS[route];
  if (window.location.pathname !== targetPath) {
    window.history.pushState({ route }, '', targetPath);
    window.dispatchEvent(new CustomEvent(APP_ROUTE_CHANGE_EVENT, { detail: { route } }));
  }
}

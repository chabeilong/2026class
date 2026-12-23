export type AppRoute = 'pet' | 'dashboard' | 'settings';

export function getAppRoute(hash = window.location.hash): AppRoute {
  if (hash.startsWith('#/dashboard')) {
    return 'dashboard';
  }
  if (hash.startsWith('#/settings')) {
    return 'settings';
  }
  return 'pet';
}

export function applyRouteBodyClass(route: AppRoute): void {
  document.body.classList.toggle('pet-window', route === 'pet');
}

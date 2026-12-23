import { useEffect, useState } from 'react';

import { applyRouteBodyClass, type AppRoute, getAppRoute } from './lib/routing';
import { DashboardView } from './views/DashboardView';
import { PetView } from './views/PetView';
import { SettingsView } from './views/SettingsView';

export default function App() {
  const [route, setRoute] = useState<AppRoute>(() => getAppRoute());

  useEffect(() => {
    applyRouteBodyClass(route);
  }, [route]);

  useEffect(() => {
    const handleHashChange = (): void => {
      setRoute(getAppRoute());
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => {
      window.removeEventListener('hashchange', handleHashChange);
    };
  }, []);

  if (route === 'dashboard') {
    return <DashboardView />;
  }
  if (route === 'settings') {
    return <SettingsView />;
  }
  return <PetView />;
}

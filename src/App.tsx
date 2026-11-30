import {useCallback, useEffect, useState} from 'react';
import {AdminPage} from './pages/AdminPage';
import {LandingPage} from './pages/LandingPage';
import {StorePage} from './pages/StorePage';
import type {StoreApp} from './types';

type RoutePath = '/' | '/store' | '/admin';

function resolveRoute(pathname: string): RoutePath {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/store') return '/store';
  if (clean === '/admin') return '/admin';
  return '/';
}

export default function App() {
  const [route, setRoute] = useState<RoutePath>(() =>
    resolveRoute(window.location.pathname),
  );
  const [apps, setApps] = useState<StoreApp[]>([]);
  const [loading, setLoading] = useState(true);

  const navigate = useCallback((nextPath: RoutePath) => {
    const current = resolveRoute(window.location.pathname);
    if (current !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    setRoute(nextPath);
    window.scrollTo({top: 0, behavior: 'instant'});
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setRoute(resolveRoute(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/apps')
      .then((res) => res.json())
      .then((data: {apps?: StoreApp[]}) => {
        if (active && Array.isArray(data.apps)) {
          setApps(data.apps);
        }
      })
      .catch(() => {
        // Keep empty list if network unavailable
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (route === '/admin') {
    return (
      <AdminPage
        apps={apps}
        onAppsChange={setApps}
        onNavigateStore={() => navigate('/store')}
        onNavigateHome={() => navigate('/')}
      />
    );
  }

  if (route === '/store') {
    return (
      <StorePage
        apps={apps}
        loading={loading}
        onBack={() => navigate('/')}
      />
    );
  }

  return <LandingPage onExplore={() => navigate('/store')} />;
}

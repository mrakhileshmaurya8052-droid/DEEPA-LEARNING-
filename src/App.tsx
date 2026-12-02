import {useCallback, useEffect, useState} from 'react';
import {ErrorBoundary} from './components/ErrorBoundary';
import {STARTER_APPS, subscribeStoreApps} from './lib/storeService';
import {AdminPage} from './pages/AdminPage';
import {LandingPage} from './pages/LandingPage';
import {StorePage} from './pages/StorePage';
import type {StoreApp} from './types';

type RoutePath = '/' | '/store' | '/admin';

function resolveRoute(loc: Location): RoutePath {
  const clean = loc.pathname.replace(/\/+$/, '') || '/';
  const hash = loc.hash.replace(/^#\/?/, '').toLowerCase();
  const pageParam = new URLSearchParams(loc.search).get('page')?.toLowerCase();
  if (clean === '/store' || hash === 'store' || pageParam === 'store') return '/store';
  if (clean === '/admin' || hash === 'admin' || pageParam === 'admin') return '/admin';
  return '/';
}

function AppContent() {
  const [route, setRoute] = useState<RoutePath>(() =>
    resolveRoute(window.location),
  );
  const [apps, setApps] = useState<StoreApp[]>(STARTER_APPS);
  const [hasRemoteApps, setHasRemoteApps] = useState(false);
  const [loading, setLoading] = useState(true);

  const navigate = useCallback((nextPath: RoutePath) => {
    const current = resolveRoute(window.location);
    if (current !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    setRoute(nextPath);
    window.scrollTo({top: 0, behavior: 'instant'});
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setRoute(resolveRoute(window.location));
    };
    window.addEventListener('popstate', onPopState);
    window.addEventListener('hashchange', onPopState);
    return () => {
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('hashchange', onPopState);
    };
  }, []);

  useEffect(() => {
    const unsub = subscribeStoreApps(
      (remoteApps) => {
        if (remoteApps.length > 0) {
          const remoteById = new Map(remoteApps.map((item) => [item.id, item]));
          const remoteUrls = new Set(
            remoteApps.map((item) => `${item.name.trim()}::${item.url.trim()}`),
          );
          const builtIn = STARTER_APPS.filter(
            (starter) =>
              !remoteById.has(starter.id) &&
              !remoteUrls.has(`${starter.name.trim()}::${starter.url.trim()}`),
          );
          setApps([...builtIn, ...remoteApps]);
          setHasRemoteApps(true);
        } else {
          setApps(STARTER_APPS);
          setHasRemoteApps(false);
        }
        setLoading(false);
      },
      () => {
        setApps(STARTER_APPS);
        setLoading(false);
      },
    );
    return () => unsub();
  }, []);

  if (route === '/admin') {
    return (
      <AdminPage
        apps={apps}
        hasRemoteApps={hasRemoteApps}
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

export default function App() {
  return (
    <ErrorBoundary>
      <AppContent />
    </ErrorBoundary>
  );
}

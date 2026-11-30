import {useCallback, useEffect, useState} from 'react';
import {ErrorBoundary} from './components/ErrorBoundary';
import {STARTER_APPS, subscribeStoreApps} from './lib/storeService';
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

function AppContent() {
  const [route, setRoute] = useState<RoutePath>(() =>
    resolveRoute(window.location.pathname),
  );
  const [apps, setApps] = useState<StoreApp[]>(STARTER_APPS);
  const [hasRemoteApps, setHasRemoteApps] = useState(false);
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
    const unsub = subscribeStoreApps(
      (remoteApps) => {
        if (remoteApps.length > 0) {
          setApps(remoteApps);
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

import { useLayoutEffect } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Computer } from './computer/Computer';
import { Helper } from './helper/Helper';
import { HomeScreen } from './home/HomeScreen';
import { Splash } from './home/Splash';
import { useAppUpdates } from './hooks/useAppUpdates';
import { useRoute } from './hooks/useRoute';
import { Online } from './online/Online';

function CurrentPage() {
  const route = useRoute();
  useAppUpdates(route.page === 'home');
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
  }, [route.page]);

  switch (route.page) {
    case 'home':
      return <HomeScreen />;
    case 'helper':
      return <Helper />;
    case 'computer':
      return <Computer key={route.view} view={route.view} />;
    case 'friends':
      return <Online />;
    case 'room':
      return <Online code={route.code} />;
  }
}

export const App = () => (
  <>
    <ErrorBoundary>
      <CurrentPage />
    </ErrorBoundary>
    <Splash />
  </>
);

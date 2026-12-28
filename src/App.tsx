import { useEffect, useLayoutEffect, useMemo, useReducer } from 'react';
import { Splash } from './components/Splash';
import { reducer, type AppState } from './game/reducer';
import { loadGame, saveGame } from './game/storage';
import { Helper } from './Helper';
import { applyLook } from './hooks/switchLook';
import { AppContext } from './hooks/useApp';
import { useAppUpdates } from './hooks/useAppUpdates';
import { useRoute } from './hooks/useRoute';
import { Computer } from './online/computer/Computer';
import { Online } from './online/Online';
import { HomeScreen } from './screens/HomeScreen';

const startState = (): AppState => ({
  game: loadGame(),
  past: [],
  note: '',
  tab: 'r',
  panel: null,
});

function CurrentPage() {
  const route = useRoute();
  useAppUpdates(route.page === 'home');
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
  }, [route.page]);
  if (route.page === 'helper') return <Helper />;
  if (route.page === 'home') return <HomeScreen />;
  if (route.page === 'computer') return <Computer key={route.view} view={route.view} />;
  return <Online code={route.page === 'room' ? route.code : undefined} />;
}

export function App() {
  const [state, dispatch] = useReducer(reducer, null, startState);
  const { game } = state;
  const app = useMemo(() => ({ ...state, dispatch }), [state]);

  useLayoutEffect(() => applyLook(game.look), [game.look]);
  useEffect(() => saveGame(game), [game]);

  return (
    <AppContext.Provider value={app}>
      <CurrentPage />
      <Splash />
    </AppContext.Provider>
  );
}

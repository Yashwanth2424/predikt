import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useReducer,
  useRef,
  type MouseEvent,
} from 'react';
import { Header } from './components/Header';
import type { Step } from './game/game';
import { reducer, type AppState } from './game/reducer';
import { loadGame, saveGame } from './game/storage';
import { animateCards, rememberCards } from './hooks/cardMotion';
import { applyLook } from './hooks/switchLook';
import { useScreenAwake } from './hooks/useScreenAwake';
import { AppContext } from './hooks/useApp';
import { CardsScreen } from './screens/CardsScreen';
import { EntryScreen } from './screens/EntryScreen';
import { NewGameScreen } from './screens/NewGameScreen';
import { PlayersScreen } from './screens/PlayersScreen';
import { PlayScreen } from './screens/PlayScreen';
import { PredictScreen } from './screens/PredictScreen';
import { ResultScreen } from './screens/ResultScreen';
import { RoundScreen } from './screens/RoundScreen';
import { ScoresScreen } from './screens/ScoresScreen';
import { StarterScreen } from './screens/StarterScreen';
import { TrumpScreen } from './screens/TrumpScreen';

const SCREENS: Record<Step, () => React.ReactNode> = {
  players: PlayersScreen,
  round: RoundScreen,
  trump: TrumpScreen,
  cards: CardsScreen,
  starter: StarterScreen,
  predict: PredictScreen,
  play: PlayScreen,
  result: ResultScreen,
};

function CurrentScreen({ game, panel }: AppState) {
  if (panel?.type === 'scores') return <ScoresScreen />;
  if (panel?.type === 'entry')
    return <EntryScreen entry={panel.entry} isNew={panel.isNew} />;
  if (panel?.type === 'newGame') return <NewGameScreen />;
  const Screen = SCREENS[game.step];
  return <Screen />;
}

const startState = (): AppState => ({
  game: loadGame(),
  past: [],
  note: '',
  tab: 'r',
  panel: null,
});

function useCardMotion({ game, panel }: AppState) {
  const previous = useRef(game);
  useLayoutEffect(() => {
    const old = previous.current;
    previous.current = game;
    if (old.step !== game.step || panel) return;
    animateCards({
      goingBack:
        game.hand.length < old.hand.length || game.played.length < old.played.length,
      playing: game.step === 'play',
    });
  }, [game, panel]);
}

function rememberTap(event: MouseEvent) {
  const button = (event.target as Element).closest('button');
  if (!button) return;
  const isPlayButton = button.classList.contains('primary');
  const suggested = isPlayButton ? document.querySelector('.card.hint') : null;
  rememberCards(suggested ?? button);
}

export function App() {
  const [state, dispatch] = useReducer(reducer, null, startState);
  const { game, panel } = state;
  const app = useMemo(() => ({ ...state, dispatch }), [state]);
  const view = `${panel?.type ?? game.step}-${game.played.length}-${game.predictions.filter((p) => p !== null).length}`;

  useLayoutEffect(() => applyLook(game.look), [game.look]);

  // Runs before the card motion, which measures where everything ends up.
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
    document.querySelector('h1')?.focus({ preventScroll: true });
  }, [view]);

  useCardMotion(state);
  useScreenAwake(game.step !== 'players');

  useEffect(() => saveGame(game), [game]);

  return (
    <AppContext.Provider value={app}>
      <div className="app" onClickCapture={rememberTap}>
        <Header />
        <CurrentScreen {...state} />
      </div>
    </AppContext.Provider>
  );
}

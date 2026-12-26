import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useReducer,
  useRef,
  type ComponentType,
  type MouseEvent,
} from 'react';
import { Header } from './components/Header';
import type { Step } from './game/game';
import { reducer, type AppState } from './game/reducer';
import { loadGame, saveGame } from './game/storage';
import { animateCards, rememberCards } from './hooks/cardMotion';
import { applyLook } from './hooks/switchLook';
import { useRoundEnding } from './hooks/useRoundEnding';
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

const SCREENS: Record<Step, ComponentType> = {
  players: PlayersScreen,
  round: RoundScreen,
  trump: TrumpScreen,
  cards: CardsScreen,
  starter: StarterScreen,
  predict: PredictScreen,
  play: PlayScreen,
  result: ResultScreen,
};

interface CurrentScreenProps {
  state: AppState;
  isEnding: boolean;
  showResult: () => void;
}

function CurrentScreen({ state, isEnding, showResult }: CurrentScreenProps) {
  const { game, panel } = state;
  if (panel?.type === 'scores') return <ScoresScreen />;
  if (panel?.type === 'entry')
    return <EntryScreen entry={panel.entry} isNew={panel.isNew} />;
  if (panel?.type === 'newGame') return <NewGameScreen />;
  if (isEnding) return <PlayScreen isEnding onShowResult={showResult} />;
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

function useCardMotion({ game, panel }: AppState, isEnding: boolean) {
  const previous = useRef(game);
  useLayoutEffect(() => {
    const old = previous.current;
    previous.current = game;
    if (old === game || panel || (old.step !== game.step && !isEnding)) return;
    animateCards({
      goingBack:
        game.hand.length < old.hand.length || game.played.length < old.played.length,
      playing: isEnding || game.step === 'play',
    });
  }, [game, panel, isEnding]);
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
  const { isEnding, showResult } = useRoundEnding(game.step);
  const view = `${panel?.type ?? game.step}-${isEnding}-${game.played.length}-${game.predictions.filter((p) => p !== null).length}`;

  useLayoutEffect(() => applyLook(game.look), [game.look]);

  // Runs before the card motion, which measures where everything ends up.
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
    document.querySelector('h1')?.focus({ preventScroll: true });
  }, [view]);

  useCardMotion(state, isEnding);
  useScreenAwake(game.step !== 'players');

  useEffect(() => saveGame(game), [game]);

  return (
    <AppContext.Provider value={app}>
      <div className="app" onClickCapture={rememberTap}>
        <Header />
        <CurrentScreen state={state} isEnding={isEnding} showResult={showResult} />
      </div>
    </AppContext.Provider>
  );
}

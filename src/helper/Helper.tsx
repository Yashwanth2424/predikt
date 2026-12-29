import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useReducer,
  useRef,
  type ComponentType,
  type MouseEvent,
} from 'react';
import { useScreenAwake } from '../hooks/useScreenAwake';
import { animateCards, rememberCards } from '../utils/cardMotion';
import type { Step } from './game';
import { Header } from './Header';
import { reducer, startState, type HelperState } from './reducer';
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
import { loadGame, saveGame } from './storage';
import { HelperContext, useHelper } from './useHelper';
import { useRoundEnding } from './useRoundEnding';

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
  state: HelperState;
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

function useCardMotion({ game, panel }: HelperState, isEnding: boolean) {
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

function HelperScreens() {
  const state = useHelper();
  const { game, panel } = state;
  const { isEnding, showResult } = useRoundEnding(game.step);
  const view = `${panel?.type ?? game.step}-${isEnding}-${game.played.length}-${game.predictions.filter((p) => p !== null).length}`;

  // Runs before the card motion, which measures where everything ends up.
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
    document.querySelector('h1')?.focus({ preventScroll: true });
  }, [view]);

  useCardMotion(state, isEnding);
  useScreenAwake(game.step !== 'players');

  return (
    <div className="app" onClickCapture={rememberTap}>
      <Header />
      <CurrentScreen state={state} isEnding={isEnding} showResult={showResult} />
    </div>
  );
}

export function Helper() {
  const [state, dispatch] = useReducer(reducer, null, () => startState(loadGame()));
  const helper = useMemo(() => ({ ...state, dispatch }), [state]);

  useEffect(() => saveGame(state.game), [state.game]);

  return (
    <HelperContext value={helper}>
      <HelperScreens />
    </HelperContext>
  );
}

import {
  cardName,
  colourOf,
  isSpecial,
  SUIT_NAMES,
  SUITS,
  suitIndex,
  toCode,
  type Card,
  type Suit,
} from './cards';
import {
  copiesLeft,
  countInHand,
  forbiddenPrediction,
  furthestStep,
  hasSameNames,
  isLastRound,
  isTrumpKnown,
  newGame,
  nextToPredict,
  playerName,
  predictionOf,
  range,
  replay,
  roundsFor,
  STEPS,
  turnOrder,
  type Game,
  type Step,
} from './game';
import { saveScore, scoreProblem, type RoundScore } from './scores';
import { legalCards, NO_SUIT } from './trick';

export type Tab = Suit | 'special';

export type Panel =
  | { type: 'scores' }
  | { type: 'entry'; entry: RoundScore; isNew: boolean; returnToGame: boolean }
  | { type: 'newGame'; players: number };

export interface AppState {
  game: Game;
  past: Game[];
  note: string;
  tab: Tab;
  panel: Panel | null;
}

export type Action =
  | { type: 'setPlayers'; players: number }
  | { type: 'setName'; player: number; name: string }
  | { type: 'switchLook' }
  | { type: 'goTo'; step: Step }
  | { type: 'next' }
  | { type: 'back' }
  | { type: 'undo' }
  | { type: 'setRound'; round: number }
  | { type: 'setTab'; tab: Tab }
  | { type: 'turnUp'; card: Card }
  | { type: 'clearTurnedUp' }
  | { type: 'chooseTrump'; suit: Suit }
  | { type: 'toggleCard'; card: Card }
  | { type: 'removeCard'; card: Card }
  | { type: 'clearHand' }
  | { type: 'setStarter'; player: number }
  | { type: 'predict'; tricks: number }
  | { type: 'play'; card: Card }
  | { type: 'openScores' }
  | { type: 'closePanel' }
  | { type: 'enterScore'; returnToGame: boolean }
  | { type: 'editScore'; round: number }
  | { type: 'changeScore'; field: 'said' | 'won'; player: number; by: number }
  | { type: 'saveScore' }
  | { type: 'deleteScore' }
  | { type: 'askNewGame' }
  | { type: 'startNewGame' };

const MAX_UNDO = 50;

export const tabOf = (card: Card): Tab =>
  isSpecial(card) ? 'special' : (colourOf(card) as Suit);

const emptyRound = {
  turnedUp: null,
  dealersChoice: null,
  hand: [],
  predictions: [],
  played: [],
} satisfies Partial<Game>;

const withHand = (game: Game, hand: Card[]): Game => ({
  ...game,
  hand,
  predictions: [],
  played: [],
});

const nextStarter = (game: Game) =>
  game.starter === null ? null : (game.starter + 1) % game.players;

const nextRound = (game: Game): Game => ({
  ...game,
  ...emptyRound,
  round: game.round + 1,
  starter: nextStarter(game),
  step: 'trump',
});

function toggleCard(state: AppState, card: Card): AppState {
  const { game } = state;
  if (!isSpecial(card) && game.hand.includes(card)) return removeCard(state, card);
  if (copiesLeft(game, card) <= 0) {
    const note = isSpecial(card)
      ? `All 4 ${cardName(card)}s are used.`
      : `${cardName(card)} is the turned-up card.`;
    return { ...state, note };
  }
  if (game.hand.length >= game.round) {
    return { ...state, note: 'Hand is full. Tap a card to remove it.' };
  }
  return { ...state, game: withHand(game, [...game.hand, card]) };
}

function removeCard(state: AppState, card: Card): AppState {
  const hand = [...state.game.hand];
  hand.splice(hand.indexOf(card), 1);
  return { ...state, game: withHand(state.game, hand) };
}

function turnUp(state: AppState, card: Card): AppState {
  const { game } = state;
  const inHand = countInHand(game, card);
  if (inHand >= (isSpecial(card) ? 4 : 1)) {
    const note = isSpecial(card)
      ? `All 4 ${cardName(card)}s are already in your hand.`
      : `${cardName(card)} is already in your hand.`;
    return { ...state, note };
  }
  return {
    ...state,
    tab: 'r',
    game: {
      ...withHand(game, game.hand),
      turnedUp: card,
      dealersChoice: null,
      step: card === 'W' ? 'trump' : 'cards',
    },
  };
}

function predict(state: AppState, tricks: number): AppState {
  const { game } = state;
  const player = nextToPredict(game);
  if (player === null || tricks === forbiddenPrediction(game, player)) return state;
  const predictions = range(game.players).map((p) =>
    p === player ? tricks : predictionOf(game, p),
  );
  const next = { ...game, predictions, played: [] };
  return { ...state, game: { ...next, step: furthestStep(next) } };
}

function playCard(state: AppState, card: Card): AppState {
  const { game } = state;
  const before = replay(game);
  const code = toCode(card);
  const suit = suitIndex(code);
  let note = '';

  if (before.turn === 0) {
    if (!before.hand.includes(code)) return state;
    if (!legalCards(before.hand, before.trick).includes(code)) {
      const led = SUIT_NAMES[SUITS[before.trick.led]].toLowerCase();
      return { ...state, note: `You must follow ${led}.` };
    }
  } else {
    if (!before.unseen.includes(code)) {
      return { ...state, note: `${cardName(card)} is already used or in your hand.` };
    }
    if (suit !== NO_SUIT && before.voids[before.turn].has(suit)) {
      const name = playerName(game, before.turn);
      const colour = SUIT_NAMES[SUITS[suit]].toLowerCase();
      note = `${name} did not follow ${colour} earlier. Wrong tap? Press Undo.`;
    }
  }

  const played = [...game.played, card];
  const next: Game = { ...game, played };
  const after = replay(next);
  if (played.length === game.round * game.players) {
    const score = {
      round: game.round,
      said: range(game.players).map((p) => predictionOf(game, p) ?? 0),
      won: after.wins,
    };
    const scores = saveScore(game.scores, score);
    return { ...state, note, game: { ...next, scores, step: 'result' } };
  }
  const { led } = after.trick;
  const fallback = state.tab === 'special' ? 'r' : state.tab;
  return { ...state, note, game: next, tab: led === NO_SUIT ? fallback : SUITS[led] };
}

function goNext(state: AppState): AppState {
  const { game } = state;
  switch (game.step) {
    case 'players':
      return { ...state, game: { ...game, step: 'round' } };
    case 'round':
      return { ...state, tab: 'r', game: { ...game, step: 'trump' } };
    case 'trump':
      if (!isTrumpKnown(game)) return state;
      return { ...state, tab: 'r', game: { ...game, step: 'cards' } };
    case 'cards':
      if (game.hand.length < game.round) return state;
      return { ...state, game: { ...game, step: 'starter' } };
    case 'starter':
      return { ...state, game: { ...game, step: furthestStep(game) } };
    case 'result':
      return isLastRound(game)
        ? { ...state, panel: { type: 'scores' } }
        : { ...state, tab: 'r', game: nextRound(game) };
    default:
      return state;
  }
}

function goBack(state: AppState): AppState {
  const { game } = state;
  if (game.step === 'predict') {
    const last = turnOrder(game).findLast((p) => predictionOf(game, p) !== null);
    if (last !== undefined) {
      const predictions = game.predictions.map((value, p) => (p === last ? null : value));
      return { ...state, game: { ...game, predictions } };
    }
  }
  const step = STEPS[Math.max(0, STEPS.indexOf(game.step) - 1)];
  return { ...state, tab: 'r', game: { ...game, step } };
}

function undo(state: AppState): AppState {
  const previous = state.past.at(-1);
  if (!previous) return state;
  const { look, names, scores, step } = state.game;
  const reopensRound = step === 'result' && previous.step === 'play';
  return {
    ...state,
    past: state.past.slice(0, -1),
    game: {
      ...previous,
      look,
      names,
      scores: reopensRound ? scores.filter((s) => s.round !== previous.round) : scores,
    },
  };
}

function gameReducer(state: AppState, action: Action): AppState {
  const { game } = state;
  switch (action.type) {
    case 'setPlayers': {
      const { players } = action;
      if (players === game.players) return state;
      if (game.scores.length) return { ...state, panel: { type: 'newGame', players } };
      const round = Math.min(game.round, roundsFor(players));
      return {
        ...state,
        game: { ...game, ...emptyRound, players, round, starter: null },
      };
    }
    case 'setRound': {
      const changed = action.round !== game.round;
      const base = changed
        ? { ...game, ...emptyRound, round: action.round, starter: null }
        : game;
      return { ...state, tab: 'r', game: { ...base, step: 'trump' } };
    }
    case 'goTo':
      return { ...state, tab: 'r', game: { ...game, step: action.step } };
    case 'next':
      return goNext(state);
    case 'back':
      return goBack(state);
    case 'turnUp':
      return turnUp(state, action.card);
    case 'clearTurnedUp':
      return {
        ...state,
        game: { ...withHand(game, game.hand), turnedUp: null, dealersChoice: null },
      };
    case 'chooseTrump':
      return {
        ...state,
        tab: 'r',
        game: {
          ...withHand(game, game.hand),
          dealersChoice: action.suit,
          step: 'cards',
        },
      };
    case 'toggleCard':
      return toggleCard(state, action.card);
    case 'removeCard':
      return { ...removeCard(state, action.card), tab: tabOf(action.card) };
    case 'clearHand':
      return { ...state, game: withHand(game, []) };
    case 'setStarter': {
      const changed = action.player !== game.starter;
      const next = changed
        ? { ...game, starter: action.player, predictions: [], played: [] }
        : game;
      return { ...state, game: { ...next, step: furthestStep(next) } };
    }
    case 'predict':
      return predict(state, action.tricks);
    case 'play':
      return playCard(state, action.card);
    default:
      return state;
  }
}

function newScoreEntry({ round, players, scores }: Game, returnToGame: boolean): Panel {
  const open = range(roundsFor(players))
    .map((i) => i + 1)
    .filter((r) => !scores.some((s) => s.round === r));
  const next = open.includes(round) ? round : (open.find((r) => r > round) ?? open[0]);
  if (!next) return { type: 'scores' };
  const zeros = Array<number>(players).fill(0);
  return {
    type: 'entry',
    entry: { round: next, said: zeros, won: zeros },
    isNew: true,
    returnToGame,
  };
}

function saveEntry(state: AppState): AppState {
  const { game, panel } = state;
  if (panel?.type !== 'entry' || scoreProblem(panel.entry)) return state;
  const scored = { ...game, scores: saveScore(game.scores, panel.entry) };
  const finishesRound =
    panel.isNew &&
    panel.entry.round === game.round &&
    game.step !== 'result' &&
    !isLastRound(game);
  return {
    ...state,
    tab: 'r',
    panel: { type: 'scores' },
    game: finishesRound ? nextRound(scored) : scored,
    past: finishesRound ? [] : state.past,
  };
}

function panelReducer(state: AppState, action: Action): AppState | null {
  const { game, panel } = state;
  switch (action.type) {
    case 'openScores':
      return { ...state, panel: { type: 'scores' } };
    case 'closePanel':
      return {
        ...state,
        panel: panel?.type === 'entry' && !panel.returnToGame ? { type: 'scores' } : null,
      };
    case 'enterScore':
      return { ...state, panel: newScoreEntry(game, action.returnToGame) };
    case 'editScore': {
      const entry = game.scores.find((s) => s.round === action.round);
      if (!entry) return state;
      return {
        ...state,
        panel: { type: 'entry', entry, isNew: false, returnToGame: false },
      };
    }
    case 'changeScore': {
      if (panel?.type !== 'entry') return state;
      const { entry } = panel;
      const values = entry[action.field].map((value, p) =>
        p === action.player
          ? Math.min(entry.round, Math.max(0, value + action.by))
          : value,
      );
      return {
        ...state,
        panel: { ...panel, entry: { ...entry, [action.field]: values } },
      };
    }
    case 'saveScore':
      return saveEntry(state);
    case 'deleteScore': {
      if (panel?.type !== 'entry') return state;
      const scores = game.scores.filter((s) => s.round !== panel.entry.round);
      return { ...state, game: { ...game, scores }, panel: { type: 'scores' } };
    }
    case 'askNewGame':
      return { ...state, panel: { type: 'newGame', players: game.players } };
    case 'startNewGame': {
      const players = panel?.type === 'newGame' ? panel.players : game.players;
      const { names, look } = game;
      return {
        ...state,
        past: [],
        note: '',
        panel: null,
        game: { ...newGame, names, look, players },
      };
    }
    default:
      return null;
  }
}

const leavesNames = (action: Action) =>
  action.type === 'next' || (action.type === 'goTo' && action.step !== 'players');

export function reducer(state: AppState, action: Action): AppState {
  const { game } = state;
  switch (action.type) {
    case 'setTab':
      return { ...state, note: '', tab: action.tab };
    case 'setName': {
      const names = game.names.map((name, i) =>
        i === action.player - 1 ? action.name : name,
      );
      return { ...state, game: { ...game, names } };
    }
    case 'switchLook': {
      const look = game.look === 'blue' ? 'white' : 'blue';
      return { ...state, game: { ...game, look } };
    }
    case 'undo':
      return undo({ ...state, note: '' });
  }

  const panelState = panelReducer(state, action);
  if (panelState) return panelState;

  if (game.step === 'players' && leavesNames(action) && hasSameNames(game)) {
    const note =
      'Two people have the same name. Please change one, so you can tell them apart.';
    return { ...state, note };
  }

  const next = gameReducer({ ...state, note: '' }, action);
  if (next.game === game) return next;
  return { ...next, past: [...state.past.slice(1 - MAX_UNDO), game] };
}

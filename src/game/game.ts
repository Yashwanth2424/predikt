import {
  COPIES_OF_SPECIAL,
  DECK_SIZE,
  fullDeck,
  isSpecial,
  SUITS,
  suitIndex,
  toCode,
  type Card,
  type Suit,
} from './cards';
import type { Situation } from './advisor';
import type { RoundScore } from './scores';
import { newTrick, NO_SUIT, playInto } from './trick';

export const STEPS = [
  'players',
  'round',
  'trump',
  'cards',
  'starter',
  'predict',
  'play',
  'result',
] as const;
export type Step = (typeof STEPS)[number];
export type Look = 'blue' | 'white';

// Player 0 is always the user. The others follow in turn order, starting on the left.
export interface Game {
  step: Step;
  look: Look;
  players: number;
  names: string[];
  round: number;
  turnedUp: Card | null;
  dealersChoice: Suit | null;
  hand: Card[];
  starter: number | null;
  predictions: (number | null)[];
  played: Card[];
  scores: RoundScore[];
}

export const newGame: Game = {
  step: 'players',
  look: 'blue',
  players: 4,
  names: ['', '', '', '', ''],
  round: 1,
  turnedUp: null,
  dealersChoice: null,
  hand: [],
  starter: null,
  predictions: [],
  played: [],
  scores: [],
};

export const range = (length: number) => Array.from({ length }, (_, i) => i);
export const plural = (count: number, word: string) =>
  `${count} ${word}${count === 1 ? '' : 's'}`;

export const roundsFor = (players: number) => DECK_SIZE / players;
export const isLastRound = (game: Game) => game.round === roundsFor(game.players);

export function trumpOf(game: Game): Suit | null {
  const { turnedUp } = game;
  if (isLastRound(game) || !turnedUp || turnedUp === 'J') return null;
  return turnedUp === 'W' ? game.dealersChoice : (turnedUp[0] as Suit);
}

export const isTrumpKnown = (game: Game) =>
  isLastRound(game) || game.turnedUp === 'J' || trumpOf(game) !== null;

export const givenName = (game: Game, player: number) =>
  (game.names[player - 1] ?? '').trim();

export function playerName(game: Game, player: number) {
  if (player === 0) return 'You';
  return givenName(game, player) || `Player ${player + 1}`;
}

export const allNames = (game: Game) =>
  range(game.players).map((p) => playerName(game, p));

export function hasSameNames(game: Game) {
  const names = range(game.players - 1)
    .map((i) => givenName(game, i + 1).toLowerCase())
    .filter(Boolean);
  return new Set([...names, 'you']).size !== names.length + 1;
}

export const countInHand = (game: Game, card: Card) =>
  game.hand.filter((c) => c === card).length;

export function copiesLeft(game: Game, card: Card) {
  const isTurnedUp = !isLastRound(game) && game.turnedUp === card;
  const copies = isSpecial(card) ? COPIES_OF_SPECIAL : 1;
  return copies - countInHand(game, card) - Number(isTurnedUp);
}

export const turnOrder = (game: Game) =>
  range(game.players).map((i) => ((game.starter ?? 0) + i) % game.players);

// The person before the starter deals.
export const dealerOf = (game: Game) =>
  game.starter === null ? null : (game.starter + game.players - 1) % game.players;

export const predictionOf = (game: Game, player: number) =>
  game.predictions[player] ?? null;

export const nextToPredict = (game: Game) =>
  turnOrder(game).find((p) => predictionOf(game, p) === null) ?? null;

export const totalPredicted = (game: Game) =>
  turnOrder(game).reduce((total, p) => total + (predictionOf(game, p) ?? 0), 0);

// Predictions may not add up to the number of tricks, so the last person has one blocked number.
export function forbiddenPrediction(game: Game, player: number) {
  const othersDone = turnOrder(game).every(
    (p) => p === player || predictionOf(game, p) !== null,
  );
  if (!othersDone) return null;
  const rest = game.round - totalPredicted(game) + (predictionOf(game, player) ?? 0);
  return rest >= 0 ? rest : null;
}

export function furthestStep(game: Game): Step {
  if (!isTrumpKnown(game)) return 'trump';
  if (game.hand.length < game.round) return 'cards';
  if (game.starter === null) return 'starter';
  if (nextToPredict(game) !== null) return 'predict';
  return game.played.length < game.round * game.players ? 'play' : 'result';
}

export interface TableCard {
  player: number;
  card: Card;
  index: number;
}

export interface RoundState extends Situation {
  table: TableCard[];
  lastTrick: TableCard[] | null;
  lastWinner: TableCard | null;
  tricksDone: number;
}

function removeOne(cards: number[], card: number) {
  const index = cards.indexOf(card);
  if (index >= 0) cards.splice(index, 1);
}

// Replays the cards played so far to work out the current state of the round.
export function replay(game: Game): RoundState {
  const { players, round } = game;
  const trump = trumpOf(game);
  const hand = game.hand.map(toCode);
  const unseen = fullDeck();
  hand.forEach((card) => removeOne(unseen, card));
  if (game.turnedUp && !isLastRound(game)) removeOne(unseen, toCode(game.turnedUp));

  const state: RoundState = {
    players,
    trump: trump ? SUITS.indexOf(trump) : NO_SUIT,
    hand,
    unseen,
    handSizes: Array(players).fill(round),
    voids: range(players).map(() => new Set<number>()),
    turn: game.starter ?? 0,
    trick: newTrick(),
    wins: Array(players).fill(0),
    said: range(players).map((p) => predictionOf(game, p)),
    target: predictionOf(game, 0),
    forbidden: forbiddenPrediction(game, 0),
    table: [],
    lastTrick: null,
    lastWinner: null,
    tricksDone: 0,
  };

  game.played.forEach((card, index) => {
    const code = toCode(card);
    const suit = suitIndex(code);
    const player = state.turn;
    removeOne(player === 0 ? hand : unseen, code);
    state.handSizes[player]--;

    if (suit !== NO_SUIT) {
      const { led, hasWizard } = state.trick;
      if (led !== NO_SUIT && !hasWizard && suit !== led) state.voids[player].add(led);
      state.voids[player].delete(suit);
    }
    playInto(state.trick, player, code, state.trump);
    state.table.push({ player, card, index });

    if (state.trick.size < players) {
      state.turn = (player + 1) % players;
      return;
    }
    const { winner } = state.trick;
    state.wins[winner]++;
    state.tricksDone++;
    state.turn = winner;
    state.lastTrick = state.table;
    state.lastWinner = state.table.find((c) => c.player === winner) ?? null;
    state.table = [];
    state.trick = newTrick();
  });
  return state;
}

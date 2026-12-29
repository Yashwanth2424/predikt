import {
  colourOf,
  fromCode,
  fullDeck,
  isSpecial,
  roundsFor,
  sortCards,
  SUITS,
  toCode,
  type Card,
  type Suit,
} from './cards';
import type { Look, MatchView, Move, Phase, PlayedCard } from './protocol';
import { saveScore, sum, type RoundScore } from './scores';
import { legalCards, newTrick, NO_SUIT, playInto, power } from './trick';

import { expectedTricks } from './computerPlayer';

export const TURN_TIME = 45_000;
const IDLE_TIME = 15_000;
const AWAY_TIME = 8_000;
const LEFT_TIME = 1_500;
const TRICK_TIME = 3_000;
const COMPUTER_TIME = 1_400;
const DEAL_TIME = 6_500;
const RESULT_TIME = 40_000;

export interface Seat {
  id: string;
  name: string;
  look?: Look;
  isIdle?: boolean;
  isComputer?: boolean;
}

export interface Match {
  seats: Seat[];
  phase: Phase;
  round: number;
  rounds?: number;
  dealer: number;
  turn: number;
  hands: Card[][];
  turnedUp: Card | null;
  trump: Suit | null;
  predictions: (number | null)[];
  table: PlayedCard[];
  playedCount: number;
  wins: number[];
  winner: number | null;
  lastTrick?: { table: PlayedCard[]; winner: number } | null;
  // All cards of the earlier tricks in this round.
  gone?: Card[];
  ready: boolean[];
  scores: RoundScore[];
  deadline: number | null;
}

export interface Presence {
  online: Set<string>;
  members: Set<string>;
}

type Random = (below: number) => number;

const secureRandom: Random = (below) =>
  crypto.getRandomValues(new Uint32Array(1))[0] % below;

const lastRound = ({ rounds, seats }: Match) => rounds ?? roundsFor(seats.length);

function shuffledDeck(random: Random) {
  const deck = fullDeck().map(fromCode);
  for (let i = deck.length - 1; i > 0; i--) {
    const j = random(i + 1);
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

const after = (match: Match, seat: number) => (seat + 1) % match.seats.length;

function deal(match: Match, random: Random): Match {
  const players = match.seats.length;
  const { round } = match;
  const deck = shuffledDeck(random);
  const hands = match.seats.map((_, p) => deck.slice(p * round, (p + 1) * round));
  // The last round has no trump, also when the game is short and cards are left.
  const turnedUp = round === lastRound(match) ? null : deck[players * round];
  const dealerChooses = turnedUp === 'W';
  const hasColour = turnedUp !== null && !isSpecial(turnedUp);
  return {
    ...match,
    phase: dealerChooses ? 'trump' : 'predict',
    turn: dealerChooses ? match.dealer : after(match, match.dealer),
    hands: hands.map(sortCards),
    turnedUp,
    trump: hasColour ? (colourOf(turnedUp) as Suit) : null,
    predictions: hands.map(() => null),
    table: [],
    playedCount: 0,
    wins: hands.map(() => 0),
    winner: null,
    lastTrick: null,
    gone: [],
    ready: hands.map(() => false),
  };
}

export function startMatch(
  seats: Seat[],
  random: Random = secureRandom,
  length: number | null = null,
): Match {
  const match: Match = {
    seats,
    phase: 'predict',
    round: 1,
    rounds: Math.min(length ?? Infinity, roundsFor(seats.length)),
    dealer: random(seats.length),
    turn: 0,
    hands: [],
    turnedUp: null,
    trump: null,
    predictions: [],
    table: [],
    playedCount: 0,
    wins: [],
    winner: null,
    ready: [],
    scores: [],
    deadline: null,
  };
  return deal(match, random);
}

function currentTrick({ table, trump }: Match) {
  const trick = newTrick();
  for (const { player, card } of table) {
    playInto(trick, player, toCode(card), trump ? SUITS.indexOf(trump) : NO_SUIT);
  }
  return trick;
}

const playable = (match: Match, seat: number) =>
  legalCards(match.hands[seat].map(toCode), currentTrick(match)).map(fromCode);

// The last person to predict may not make the predictions add up to the number of tricks.
function forbidden({ predictions, round }: Match) {
  if (predictions.filter((p) => p === null).length !== 1) return null;
  const rest = round - sum(predictions.map((p) => p ?? 0));
  return rest >= 0 ? rest : null;
}

function predict(match: Match, tricks: number): Match | null {
  const isAllowed = Number.isInteger(tricks) && tricks >= 0 && tricks <= match.round;
  if (!isAllowed || tricks === forbidden(match)) return null;
  const predictions = match.predictions.with(match.turn, tricks);
  const isDone = predictions.every((p) => p !== null);
  return {
    ...match,
    predictions,
    phase: isDone ? 'play' : 'predict',
    turn: after(match, match.turn),
  };
}

function play(match: Match, card: Card): Match | null {
  const { turn, hands, table, wins, seats } = match;
  if (!playable(match, turn).includes(card)) return null;
  const next: Match = {
    ...match,
    hands: hands.with(turn, hands[turn].toSpliced(hands[turn].indexOf(card), 1)),
    table: [...table, { player: turn, card, index: match.playedCount }],
    playedCount: match.playedCount + 1,
    turn: after(match, turn),
  };
  if (next.table.length < seats.length) return next;
  const { winner } = currentTrick(next);
  return {
    ...next,
    phase: 'trick',
    winner,
    turn: winner,
    wins: wins.with(winner, wins[winner] + 1),
  };
}

function finishTrick(match: Match): Match {
  const { table, winner } = match;
  const cleared: Match = {
    ...match,
    table: [],
    winner: null,
    lastTrick: winner === null ? null : { table, winner },
    gone: [...(match.gone ?? []), ...table.map(({ card }) => card)],
    phase: 'play',
  };
  if (match.hands.some((hand) => hand.length)) return cleared;
  const said = match.predictions.map((p) => p ?? 0);
  const scores = saveScore(match.scores, { round: match.round, said, won: match.wins });
  return { ...cleared, phase: 'result', scores };
}

function nextRound(match: Match, random: Random): Match {
  if (match.round === lastRound(match)) return { ...match, phase: 'over' };
  const next = { ...match, round: match.round + 1, dealer: after(match, match.dealer) };
  return deal(next, random);
}

const withIdle = (match: Match, seat: number, isIdle: boolean): Match =>
  Boolean(match.seats[seat].isIdle) === isIdle
    ? match
    : { ...match, seats: match.seats.with(seat, { ...match.seats[seat], isIdle }) };

const isPresent = ({ online, members }: Presence, { id }: Seat) =>
  members.has(id) && online.has(id);

// Moves on once everyone who is still here is ready. Also needed when someone drops out.
export function continueIfReady(
  match: Match,
  presence: Presence,
  random: Random = secureRandom,
): Match {
  if (match.phase !== 'result' || !match.ready.includes(true)) return match;
  const isWaiting = match.seats.some(
    (s, p) => !s.isComputer && !match.ready[p] && isPresent(presence, s),
  );
  return isWaiting ? match : nextRound(match, random);
}

export function move(
  match: Match,
  seat: number,
  action: Move,
  presence: Presence,
  random: Random = secureRandom,
): Match | null {
  if (action.type === 'ready') {
    if (match.phase !== 'result') return null;
    const ready = match.ready.with(seat, true);
    return continueIfReady({ ...match, ready }, presence, random);
  }
  if (seat !== match.turn) return null;
  const next = takeTurn(match, action);
  return next && withIdle(next, seat, false);
}

function takeTurn(match: Match, action: Exclude<Move, { type: 'ready' }>): Match | null {
  switch (action.type) {
    case 'chooseTrump':
      if (match.phase !== 'trump') return null;
      return {
        ...match,
        trump: action.suit,
        phase: 'predict',
        turn: after(match, match.dealer),
      };
    case 'predict':
      return match.phase === 'predict' ? predict(match, action.tricks) : null;
    case 'play':
      return match.phase === 'play' ? play(match, action.card) : null;
  }
}

// Plays from the person's own hand, the way they would try to reach their prediction.
function automaticCard(match: Match): Card {
  const { turn, table, wins, predictions, seats } = match;
  const trump = match.trump ? SUITS.indexOf(match.trump) : NO_SUIT;
  const strength = (card: Card) => power(toCode(card), newTrick(), trump);
  const options = playable(match, turn).sort((a, b) => strength(a) - strength(b));
  const wouldWin = (card: Card) =>
    currentTrick({ ...match, table: [...table, { player: turn, card, index: 0 }] })
      .winner === turn;
  const winning = options.filter(wouldWin);
  const losing = options.filter((card) => !wouldWin(card));
  if (wins[turn] >= (predictions[turn] ?? 0)) return losing.at(-1) ?? options[0];
  const isLast = table.length === seats.length - 1;
  return (isLast ? winning[0] : winning.at(-1)) ?? options[0];
}

function automaticMove(match: Match): Match | null {
  const hand = match.hands[match.turn];
  if (match.phase === 'trump') {
    const count = (suit: Suit) => hand.filter((card) => card[0] === suit).length;
    const suit = SUITS.reduce((best, s) => (count(s) > count(best) ? s : best));
    return { ...match, trump: suit, phase: 'predict', turn: after(match, match.dealer) };
  }
  if (match.phase === 'predict') {
    const expected = expectedTricks(hand, match.trump, match.seats.length);
    const guess = Math.min(match.round, Math.max(0, Math.round(expected)));
    const other = guess === 0 || (expected > guess && guess < match.round) ? 1 : -1;
    return predict(match, guess) ?? predict(match, guess + other);
  }
  return play(match, automaticCard(match));
}

export function timeUp(match: Match, random: Random = secureRandom): Match {
  if (match.phase === 'trick') return finishTrick(match);
  if (match.phase === 'result') return nextRound(match, random);
  if (match.phase === 'over') return match;
  const next = automaticMove(match) ?? match;
  return withIdle(next, match.turn, true);
}

const isJustDealt = ({ phase, predictions, turnedUp }: Match) =>
  phase === 'trump' ||
  (phase === 'predict' && turnedUp !== 'W' && predictions.every((p) => p === null));

function timeFor(match: Match, { online, members }: Presence) {
  if (match.phase === 'over') return null;
  if (match.phase === 'trick') return TRICK_TIME;
  if (match.phase === 'result') return RESULT_TIME;
  const { id, isIdle, isComputer } = match.seats[match.turn];
  const extra = isJustDealt(match) ? DEAL_TIME : 0;
  if (isComputer) return COMPUTER_TIME + extra;
  if (!members.has(id)) return LEFT_TIME + extra;
  if (!online.has(id)) return AWAY_TIME + extra;
  return (isIdle ? IDLE_TIME : TURN_TIME) + extra;
}

export const isWaitingForMove = ({ phase }: Match) =>
  phase === 'trump' || phase === 'predict' || phase === 'play';

// A returning player gets some time to look, but reloading doesn't restart the full turn.
export const withTimeToLook = (match: Match, now: number): Match => ({
  ...match,
  deadline: Math.max(match.deadline ?? 0, now + IDLE_TIME),
});

export function withDeadline(match: Match, presence: Presence, now: number): Match {
  const time = timeFor(match, presence);
  return { ...match, deadline: time === null ? null : now + time };
}

// Everything is turned around so that the person who looks at it is always player 0.
export function matchFor(
  match: Match,
  seat: number,
  { online, members }: Presence,
  now: number,
): MatchView {
  const players = match.seats.length;
  const turned = (p: number) => (p - seat + players) % players;
  const turnedBack = (p: number) => (p + seat) % players;
  const view = <T>(values: T[]) => values.map((_, p) => values[turnedBack(p)]);
  const isMyTurn = match.turn === seat;
  const cards = (table: PlayedCard[]) =>
    table.map((played) => ({ ...played, player: turned(played.player) }));
  return {
    players: view(match.seats).map(({ id, name, look, isComputer = false }, p) => ({
      id,
      name,
      look: look ?? { picture: 0, colour: turnedBack(p) },
      isComputer,
      status: !members.has(id) ? 'left' : online.has(id) ? 'here' : 'away',
    })),
    phase: match.phase,
    round: match.round,
    rounds: lastRound(match),
    dealer: turned(match.dealer),
    turn: turned(match.turn),
    hand: match.hands[seat],
    playable: isMyTurn && match.phase === 'play' ? playable(match, seat) : [],
    turnedUp: match.turnedUp,
    trump: match.trump,
    predictions: view(match.predictions),
    forbidden: isMyTurn && match.phase === 'predict' ? forbidden(match) : null,
    table: cards(match.table),
    wins: view(match.wins),
    winner: match.winner === null ? null : turned(match.winner),
    lastTrick: match.lastTrick
      ? {
          table: cards(match.lastTrick.table),
          winner: turned(match.lastTrick.winner),
        }
      : null,
    ready: view(match.ready),
    scores: match.scores.map(({ round, said, won }) => ({
      round,
      said: view(said),
      won: view(won),
    })),
    timeLeft: match.deadline === null ? null : Math.max(0, match.deadline - now),
    turnTime: TURN_TIME,
  };
}

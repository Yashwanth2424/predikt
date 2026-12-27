import {
  colourOf,
  fromCode,
  fullDeck,
  isSpecial,
  sortCards,
  SUITS,
  toCode,
  type Card,
  type Suit,
} from '../src/game/cards';
import { saveScore, sum, type RoundScore } from '../src/game/scores';
import { legalCards, newTrick, NO_SUIT, playInto, power } from '../src/game/trick';
import type { MatchView, Move, Phase, PlayedCard } from '../src/online/protocol';

export const TURN_TIME = 45_000;
const AWAY_TIME = 8_000;
const LEFT_TIME = 1_500;
const TRICK_TIME = 2_600;
const RESULT_TIME = 40_000;

export interface Seat {
  id: string;
  name: string;
}

export interface Match {
  seats: Seat[];
  phase: Phase;
  round: number;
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

export const roundsFor = (players: number) => fullDeck().length / players;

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
  const turnedUp = deck[players * round] ?? null;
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
    ready: hands.map(() => false),
  };
}

export function startMatch(seats: Seat[], random: Random = secureRandom): Match {
  const match: Match = {
    seats,
    phase: 'predict',
    round: 1,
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
  const cleared: Match = { ...match, table: [], winner: null, phase: 'play' };
  if (match.hands.some((hand) => hand.length)) return cleared;
  const said = match.predictions.map((p) => p ?? 0);
  const scores = saveScore(match.scores, { round: match.round, said, won: match.wins });
  return { ...cleared, phase: 'result', scores };
}

function nextRound(match: Match, random: Random): Match {
  if (match.round === roundsFor(match.seats.length)) return { ...match, phase: 'over' };
  const next = { ...match, round: match.round + 1, dealer: after(match, match.dealer) };
  return deal(next, random);
}

export function move(
  match: Match,
  seat: number,
  action: Move,
  { online, members }: Presence,
  random: Random = secureRandom,
): Match | null {
  if (action.type === 'ready') {
    if (match.phase !== 'result') return null;
    const ready = match.ready.with(seat, true);
    const isWaiting = match.seats.some(
      ({ id }, p) => !ready[p] && members.has(id) && online.has(id),
    );
    return isWaiting ? { ...match, ready } : nextRound(match, random);
  }
  if (seat !== match.turn) return null;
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

const isStrong = (card: Card, trump: Suit | null) =>
  card === 'W' ||
  (!isSpecial(card) && Number(card.slice(1)) >= (card[0] === trump ? 8 : 13));

function automaticMove(match: Match): Match | null {
  const hand = match.hands[match.turn];
  if (match.phase === 'trump') {
    const count = (suit: Suit) => hand.filter((card) => card[0] === suit).length;
    const suit = SUITS.reduce((best, s) => (count(s) > count(best) ? s : best));
    return { ...match, trump: suit, phase: 'predict', turn: after(match, match.dealer) };
  }
  if (match.phase === 'predict') {
    const guess = hand.filter((card) => isStrong(card, match.trump)).length;
    return predict(match, guess) ?? predict(match, guess ? guess - 1 : 1);
  }
  const trick = currentTrick(match);
  const trump = match.trump ? SUITS.indexOf(match.trump) : NO_SUIT;
  const options = playable(match, match.turn).sort(
    (a, b) => power(toCode(a), trick, trump) - power(toCode(b), trick, trump),
  );
  const needsTricks = match.wins[match.turn] < (match.predictions[match.turn] ?? 0);
  return play(match, needsTricks ? options.at(-1)! : options[0]);
}

export function timeUp(match: Match, random: Random = secureRandom): Match {
  if (match.phase === 'trick') return finishTrick(match);
  if (match.phase === 'result') return nextRound(match, random);
  if (match.phase === 'over') return match;
  return automaticMove(match) ?? match;
}

function timeFor(match: Match, { online, members }: Presence) {
  if (match.phase === 'over') return null;
  if (match.phase === 'trick') return TRICK_TIME;
  if (match.phase === 'result') return RESULT_TIME;
  const { id } = match.seats[match.turn];
  if (!members.has(id)) return LEFT_TIME;
  return online.has(id) ? TURN_TIME : AWAY_TIME;
}

export const isWaitingForMove = ({ phase }: Match) =>
  phase === 'trump' || phase === 'predict' || phase === 'play';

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
  const view = <T>(values: T[]) => values.map((_, p) => values[(p + seat) % players]);
  const isMyTurn = match.turn === seat;
  return {
    players: view(match.seats).map(({ id, name }) => ({
      name,
      status: !members.has(id) ? 'left' : online.has(id) ? 'here' : 'away',
    })),
    phase: match.phase,
    round: match.round,
    rounds: roundsFor(players),
    dealer: turned(match.dealer),
    turn: turned(match.turn),
    hand: match.hands[seat],
    playable: isMyTurn && match.phase === 'play' ? playable(match, seat) : [],
    turnedUp: match.turnedUp,
    trump: match.trump,
    predictions: view(match.predictions),
    forbidden: isMyTurn && match.phase === 'predict' ? forbidden(match) : null,
    table: match.table.map((played) => ({ ...played, player: turned(played.player) })),
    wins: view(match.wins),
    winner: match.winner === null ? null : turned(match.winner),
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

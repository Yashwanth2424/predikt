import { fullDeck, fromCode, SUITS, toCode } from '../game/cards';
import { matchFor, timeUp, type Match, type Presence } from '../game/match';
import type { MatchView, Move } from '../game/protocol';
import { newTrick, NO_SUIT, playInto } from '../game/trick';
import { adviseNow, type Situation } from '../helper/advisor';

export const LEVELS = ['easy', 'normal', 'hard'] as const;
export type Level = (typeof LEVELS)[number];

// How often an easy player predicts one trick wrong or plays just any card.
const MISTAKES = 0.45;

// A hard player tries every choice in this many random games before it decides.
// With many cards one game takes longer, so there are fewer of them.
const practiceGames = (cards: number) => Math.round(Math.min(300, 900 / cards));

const without = (cards: number[], gone: number[]) => {
  const left = [...cards];
  for (const card of gone) left.splice(left.indexOf(card), 1);
  return left;
};

// Only uses what this player can see: the own hand, the table and the tricks before.
function situationOf(match: Match, view: MatchView): Situation {
  const { players, hand, table, turnedUp, dealer, phase, turn } = view;
  const count = players.length;
  const trump = view.trump ? SUITS.indexOf(view.trump) : NO_SUIT;
  const trick = newTrick();
  for (const { player, card } of table) playInto(trick, player, toCode(card), trump);
  const seen = [
    ...hand,
    ...table.map(({ card }) => card),
    ...(match.gone ?? []),
    ...(turnedUp ? [turnedUp] : []),
  ];
  const isPredicting = phase === 'predict';
  return {
    players: count,
    trump,
    hand: hand.map(toCode),
    unseen: without(fullDeck(), seen.map(toCode)),
    handSizes: players.map((_, p) => match.hands[(match.turn + p) % count].length),
    voids: players.map(() => new Set<number>()),
    turn: isPredicting ? (dealer + 1) % count : turn,
    trick,
    wins: [...view.wins],
    said: view.predictions,
    target: isPredicting ? null : view.predictions[0],
    forbidden: view.forbidden,
  };
}

function hardMove(match: Match, view: MatchView): Move {
  const { pick } = adviseNow(situationOf(match, view), practiceGames(view.hand.length));
  return view.phase === 'predict'
    ? { type: 'predict', tricks: pick }
    : { type: 'play', card: fromCode(pick) };
}

function mistake(match: Match, view: MatchView): Move | null {
  if (Math.random() > MISTAKES) return null;
  const { playable, forbidden, round, phase } = view;
  if (phase === 'play') {
    return { type: 'play', card: playable[Math.floor(Math.random() * playable.length)] };
  }
  const good = timeUp(match).predictions[match.turn] ?? 0;
  const tricks = good + (Math.random() < 0.5 ? 1 : -1);
  const isAllowed = tricks >= 0 && tricks <= round && tricks !== forbidden;
  return isAllowed ? { type: 'predict', tricks } : null;
}

// What a computer player of this level does, or null for the normal move.
export function moveOf(match: Match, level: Level, presence: Presence): Move | null {
  const { phase, seats, turn } = match;
  const canChoose = phase === 'predict' || phase === 'play';
  if (level === 'normal' || !canChoose || !seats[turn].isComputer) return null;
  const view = matchFor(match, turn, presence, 0);
  return level === 'hard' ? hardMove(match, view) : mistake(match, view);
}

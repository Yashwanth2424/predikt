import { fromCode, fullDeck, SUITS } from '../game/cards';
import type { Match } from '../game/match';
import { MAX_PLAYERS, MIN_PLAYERS } from '../game/protocol';
import type { Room } from '../game/room';

const PHASES = ['trump', 'predict', 'play', 'trick', 'result', 'over'];
const CARDS = new Set<unknown>(fullDeck().map(fromCode));

const isList = (value: unknown, length?: number): value is unknown[] =>
  Array.isArray(value) && (length === undefined || value.length === length);

const isCards = (value: unknown) => isList(value) && value.every((c) => CARDS.has(c));

function isMatch(match: Match) {
  const count = match.seats.length;
  const isPlayer = (value: unknown) =>
    Number.isInteger(value) && Number(value) >= 0 && Number(value) < count;
  const isTable = (table: unknown) =>
    isList(table) &&
    (table as Match['table']).every((t) => isPlayer(t.player) && CARDS.has(t.card));

  return (
    count >= MIN_PLAYERS &&
    count <= MAX_PLAYERS &&
    match.seats.every(
      ({ id, name }) => typeof id === 'string' && typeof name === 'string',
    ) &&
    PHASES.includes(match.phase) &&
    Number.isInteger(match.round) &&
    Number.isInteger(match.playedCount) &&
    isPlayer(match.dealer) &&
    isPlayer(match.turn) &&
    isList(match.hands, count) &&
    match.hands.every(isCards) &&
    [match.predictions, match.wins, match.ready].every((list) => isList(list, count)) &&
    (match.turnedUp === null || CARDS.has(match.turnedUp)) &&
    (match.trump === null || SUITS.includes(match.trump)) &&
    (match.winner === null ? match.phase !== 'trick' : isPlayer(match.winner)) &&
    isTable(match.table) &&
    (!match.lastTrick || isTable(match.lastTrick.table)) &&
    (!match.gone || isCards(match.gone)) &&
    match.scores.every(({ said, won }) => isList(said, count) && isList(won, count))
  );
}

export function isSavedRoom(value: unknown): value is Room {
  try {
    const { players, match } = value as Room;
    return (
      match !== null &&
      isMatch(match) &&
      players.length === match.seats.length &&
      players.every(({ id }, i) => id === match.seats[i].id)
    );
  } catch {
    return false;
  }
}

import { isWaitingForMove, move, timeUp, withDeadline, type Match } from '../game/match';
import type { Look, Move } from '../game/protocol';
import {
  join,
  newRoom,
  presenceOf,
  startIn,
  viewFor,
  withComputer,
  type Room,
} from '../game/room';
import type { Level } from './levels';
import { think } from './think';

// The online game's referee also runs here in the browser. The first player is the person.
const presence = (room: Room) => presenceOf(room, new Set([room.players[0].id]));

export function newComputerGame(
  name: string,
  look: Look | null,
  computers: number,
  length: number | null,
): Room {
  const result = join(newRoom(''), name, '', look);
  if ('refused' in result) throw new Error(result.refused);
  let room: Room = { ...result.room, length };
  for (let i = 0; i < computers; i++) room = withComputer(room);
  return { ...room, match: startIn(room) };
}

export const playAgain = (room: Room): Room => ({ ...room, match: startIn(room) });

export function withMove(room: Room, action: Move): Room {
  const match = room.match && move(room.match, 0, action, presence(room));
  return match ? { ...room, match: { ...match, deadline: null } } : room;
}

const isPersonsTurn = (match: Match) => isWaitingForMove(match) && match.turn === 0;

// How long until the game goes on by itself. It never hurries the person.
export function waitTime(room: Room) {
  const { match } = room;
  if (!match || match.phase === 'result' || isPersonsTurn(match)) return null;
  return withDeadline(match, presence(room), 0).deadline;
}

// The move of a computer player. Null means the normal move.
export const nextMove = async ({ match, ...room }: Room, level: Level) =>
  match ? think(match, level, presence({ ...room, match })) : null;

export function goOn(room: Room, action: Move | null = null): Room {
  const { match } = room;
  if (!match) return room;
  const next = action && move(match, match.turn, action, presence(room));
  return { ...room, match: { ...(next ?? timeUp(match)), deadline: null } };
}

export function viewOf(room: Room) {
  const you = room.players[0].id;
  return viewFor(room, you, new Set([you]), 0).match;
}

import { expect, test } from 'vitest';
import { goOn, newComputerGame, viewOf, waitTime, withMove } from '../computer/game';
import type { MatchView, Move } from '../game/protocol';
import { expected } from './expected';

function myMove({ phase, forbidden, playable }: MatchView): Move {
  if (phase === 'trump') return { type: 'chooseTrump', suit: 'r' };
  if (phase === 'play') return { type: 'play', card: playable[0] };
  if (phase === 'result') return { type: 'ready' };
  return { type: 'predict', tricks: forbidden === 0 ? 1 : 0 };
}

test.each([2, 3, 5])('shows what the referee will say, %i computer players', (count) => {
  let room = newComputerGame('', null, count, 10);
  while (room.match?.phase !== 'over') {
    if (waitTime(room) !== null) {
      room = goOn(room);
      continue;
    }
    const before = viewOf(room)!;
    const move = myMove(before);
    const guess = expected(before, move);
    room = withMove(room, move);
    const after = viewOf(room)!;
    if (move.type === 'play') {
      const { hand, table } = after;
      expect({ hand: guess?.hand, table: guess?.table }).toEqual({ hand, table });
      if (after.phase === 'play') expect(guess?.turn).toBe(after.turn);
    }
    if (move.type === 'predict') {
      expect(guess?.predictions).toEqual(after.predictions);
      if (after.phase === 'predict') expect(guess?.turn).toBe(after.turn);
    }
    expect(expected(after, move)).toBeNull();
  }
});

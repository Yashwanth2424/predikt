import { expect, test } from 'vitest';
import type { Move } from '../game/protocol';
import { goOn, newComputerGame, playAgain, viewOf, waitTime, withMove } from './game';

function myMove(room: Parameters<typeof viewOf>[0]): Move {
  const match = viewOf(room)!;
  if (match.phase === 'trump') return { type: 'chooseTrump', suit: 'r' };
  if (match.phase === 'predict') {
    return { type: 'predict', tricks: match.forbidden === 0 ? 1 : 0 };
  }
  if (match.phase === 'play') return { type: 'play', card: match.playable[0] };
  return { type: 'ready' };
}

test.each([
  [2, 5, 5],
  [3, null, 15],
  [5, 10, 10],
])('a game against %i computer players ends (length %s)', (computers, length, rounds) => {
  let room = newComputerGame('', null, computers, length);
  for (let i = 0; i < 5000 && room.match?.phase !== 'over'; i++) {
    const next = waitTime(room) === null ? withMove(room, myMove(room)) : goOn(room);
    expect(next).not.toBe(room);
    room = next;
  }
  const match = viewOf(room)!;
  expect(match.phase).toBe('over');
  expect(match.scores).toHaveLength(rounds);
  expect(viewOf(playAgain(room))).toMatchObject({ round: 1, scores: [] });
});

test('the game waits for the person without a clock', () => {
  let room = newComputerGame('', null, 2, 5);
  while (waitTime(room) !== null) room = goOn(room);
  const match = viewOf(room)!;
  expect(match.turn).toBe(0);
  expect(match.timeLeft).toBeNull();
});

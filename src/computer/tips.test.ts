import { expect, test } from 'vitest';
import type { Move } from '../game/protocol';
import { goOn, newComputerGame, viewOf, waitTime, withMove } from './game';
import { LESSON_ROUNDS, tipFor } from './tips';

function myMove(match: NonNullable<ReturnType<typeof viewOf>>): Move {
  if (match.phase === 'trump') return { type: 'chooseTrump', suit: 'g' };
  if (match.phase === 'predict') {
    return { type: 'predict', tricks: match.forbidden === 0 ? 1 : 0 };
  }
  if (match.phase === 'play') return { type: 'play', card: match.playable[0] };
  return { type: 'ready' };
}

test('the lesson explains every step and always ends', () => {
  for (let game = 0; game < 60; game++) {
    let room = newComputerGame('', null, 2, LESSON_ROUNDS);
    const seen: string[] = [];
    for (let step = 0; step < 300 && room.match?.phase !== 'over'; step++) {
      const match = viewOf(room)!;
      const tip = tipFor(match, seen);
      if (waitTime(room) === null) expect(tip).not.toBeNull();
      if (tip) {
        expect(tip.text).not.toMatch(/undefined|null|NaN/);
        expect(tip.text.length).toBeLessThan(190);
        seen.push(tip.id);
      }
      if (tip?.waits) continue;
      room = waitTime(room) === null ? withMove(room, myMove(match)) : goOn(room);
    }
    expect(room.match?.phase).toBe('over');
    expect(seen[0]).toBe('goal');
    expect(tipFor(viewOf(room)!, seen)?.id).toBe('over');
  }
});

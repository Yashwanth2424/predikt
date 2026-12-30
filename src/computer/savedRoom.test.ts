import { beforeEach, expect, test, vi } from 'vitest';
import type { Card } from '../game/cards';
import type { Phase } from '../game/protocol';
import { goOn, newComputerGame, viewOf, waitTime, withMove } from './game';
import { isSavedRoom } from './savedRoom';

beforeEach(() => {
  const saved = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => saved.get(key) ?? null,
    setItem: (key: string, value: string) => saved.set(key, value),
  });
  vi.resetModules();
});

const copy = <T>(value: T): T => JSON.parse(JSON.stringify(value));

test.each([3, 4, 5, 6])(
  'every step of a full game with %i players is accepted',
  (players) => {
    let room = newComputerGame('', null, players - 1, null);
    while (room.match?.phase !== 'over') {
      expect(isSavedRoom(copy(room))).toBe(true);
      const match = viewOf(room)!;
      if (waitTime(room) !== null) room = goOn(room);
      else if (match.phase === 'trump')
        room = withMove(room, { type: 'chooseTrump', suit: 'r' });
      else if (match.phase === 'result') room = withMove(room, { type: 'ready' });
      else if (match.phase === 'play') {
        room = withMove(room, { type: 'play', card: match.playable[0] });
      } else {
        room = withMove(room, { type: 'predict', tricks: match.forbidden === 0 ? 1 : 0 });
      }
    }
    expect(isSavedRoom(copy(room))).toBe(true);
  },
);

const REQUIRED = [
  'seats',
  'phase',
  'round',
  'dealer',
  'turn',
  'hands',
  'turnedUp',
  'trump',
  'predictions',
  'table',
  'playedCount',
  'wins',
  'winner',
  'ready',
  'scores',
];

test.each(REQUIRED)('a game without "%s" is not used', (part) => {
  const room = copy(newComputerGame('', null, 3, 5));
  expect(isSavedRoom(room)).toBe(true);
  delete (room.match as unknown as Record<string, unknown>)[part];
  expect(isSavedRoom(room)).toBe(false);
});

test('a game with an unknown card is not used', () => {
  const room = copy(newComputerGame('', null, 3, 5));
  room.match!.hands[1][0] = 'r99' as Card;
  expect(isSavedRoom(room)).toBe(false);
});

test('a game with a wrong phase is not used', () => {
  const room = copy(newComputerGame('', null, 3, 5));
  room.match!.phase = 'pause' as Phase;
  expect(isSavedRoom(room)).toBe(false);
});

test('only the damaged game is dropped', async () => {
  const room = copy(newComputerGame('', null, 3, 5));
  const damaged = copy(room);
  delete (damaged.match as unknown as Record<string, unknown>).seats;
  localStorage.setItem(
    'predikt-computer',
    JSON.stringify({
      computers: 4,
      length: 10,
      level: 'hard',
      room: damaged,
      lesson: { room, seen: ['hand'] },
      hasLearned: true,
    }),
  );
  const { loadComputerGame } = await import('./storage');
  expect(loadComputerGame()).toEqual({
    computers: 4,
    length: 10,
    level: 'hard',
    room: null,
    lesson: { room, seen: ['hand'] },
    hasLearned: true,
  });
});

test('a damaged picture does not remove the name', async () => {
  localStorage.setItem('predikt-profile', JSON.stringify({ name: 'Anna', look: null }));
  const { loadProfile } = await import('../profile/profile');
  expect(loadProfile()).toEqual({ name: 'Anna', look: { picture: 0, colour: 0 } });
});

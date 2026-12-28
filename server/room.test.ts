import { expect, it } from 'vitest';
import { cleanCode, isCode } from '../src/online/protocol';
import { startMatch } from './match';
import {
  hostOf,
  join,
  newCode,
  newRoom,
  readMessage,
  viewFor,
  withComputer,
  type Room,
} from './room';

const keyOf = (name: string) => `secret-key-of-${name}`.padEnd(16, '-');

function add(room: Room, name: string) {
  const result = join(room, name, keyOf(name));
  if ('refused' in result) throw new Error('Room is full');
  return result.room;
}

const roomWith = (...names: string[]) => names.reduce(add, newRoom('ABCDE'));

it('makes codes that can be typed back in', () => {
  for (let i = 0; i < 200; i++) expect(isCode(newCode())).toBe(true);
  expect(cleanCode(' ab-c de9f')).toBe('ABCDE');
  expect(isCode('ABCD')).toBe(false);
});

it('gives a returning player the same seat', () => {
  const room = roomWith('Anna', 'Ravi');
  const again = join(room, 'Someone else', keyOf('Anna'));
  expect(again).toMatchObject({ player: { id: room.players[0].id, name: 'Anna' } });
  expect('room' in again && again.room.players).toHaveLength(2);
});

it('lets in six players and no more', () => {
  const room = roomWith('A', 'B', 'C', 'D', 'E', 'F');
  expect(join(room, 'G', keyOf('G'))).toEqual({ refused: 'full' });
  expect(join(room, 'A', keyOf('A'))).toHaveProperty('player');
});

it('keeps names different, short and never empty', () => {
  let room = roomWith('Anna');
  room = (join(room, ' anna ', keyOf('2')) as { room: Room }).room;
  room = (join(room, 'A very long name indeed', keyOf('3')) as { room: Room }).room;
  room = (join(room, '   ', keyOf('4')) as { room: Room }).room;
  expect(room.players.map((p) => p.name)).toEqual([
    'Anna',
    'anna 2',
    'A very long na',
    'Player 4',
  ]);
});

it('does not break emoji or allow the name "You"', () => {
  const room = roomWith('🃏'.repeat(20), 'you');
  expect(room.players.map((p) => p.name)).toEqual(['🃏'.repeat(14), 'you 2']);
});

it('lets friends in after a game, but not during one', () => {
  const room = roomWith('Anna', 'Ravi', 'Mia');
  const match = startMatch(room.players);
  expect(join({ ...room, match }, 'Zoe', keyOf('Zoe'))).toEqual({ refused: 'started' });
  const over = { ...match, phase: 'over' as const };
  expect(join({ ...room, match: over }, 'Zoe', keyOf('Zoe'))).toHaveProperty('player');
});

it('makes the first player who is online the host', () => {
  const room = roomWith('Anna', 'Ravi', 'Mia');
  const [anna, ravi, mia] = room.players.map((p) => p.id);
  expect(hostOf(room, new Set([anna, ravi, mia]))).toBe(anna);
  expect(hostOf(room, new Set([ravi, mia]))).toBe(ravi);
});

it('fills seats with computer players that nobody can take over', () => {
  const room = withComputer(withComputer(roomWith('Anna')));
  expect(room.players.map((p) => p.name)).toEqual(['Anna', 'Nova', 'Pixel']);
  expect(hostOf(room, new Set())).toBeUndefined();
  const stranger = join(room, 'Nova', '');
  expect(stranger).toMatchObject({ player: { name: 'Nova 2' } });
  const view = viewFor(room, room.players[0].id, new Set(), 0);
  expect(view.players.map((p) => p.isOnline)).toEqual([false, true, true]);
});

it('never sends the secret keys', () => {
  const room = roomWith('Anna', 'Ravi');
  const view = viewFor(room, room.players[1].id, new Set([room.players[1].id]), 0);
  expect(JSON.stringify(view)).not.toContain('secret-key');
  expect(view.players.map((p) => p.isOnline)).toEqual([false, true]);
});

it('ignores messages that make no sense', () => {
  for (const text of ['', 'null', '[]', '{"type":"dance"}', '{"type":"join","name":4}']) {
    expect(readMessage(text)).toBeNull();
  }
  expect(readMessage('{"type":"react","emoji":99}')).toBeNull();
  expect(readMessage('{"type":"react","emoji":"length"}')).toBeNull();
  expect(readMessage('{"type":"join","name":"Anna","key":"short"}')).toBeNull();
});

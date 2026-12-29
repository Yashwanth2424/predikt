import { expect, it } from 'vitest';
import { startMatch } from './match';
import { cleanCode, isCode } from './protocol';
import {
  addToChat,
  emptySeats,
  hostOf,
  isOnlyPerson,
  join,
  newCode,
  newRoom,
  readMessage,
  startIn,
  type Room,
  viewFor,
  withComputer,
  withKey,
  withLook,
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

it('cleans chat messages and keeps the last fifty', () => {
  const [anna] = roomWith('Anna').players;
  const lines = addToChat([], anna, '  Hi \n\u202e there\u0007  ');
  expect(lines).toEqual([{ id: 1, from: anna.id, name: 'Anna', text: 'Hi there' }]);
  expect(addToChat(lines, anna, ' \n ')).toBe(lines);
  expect([...addToChat([], anna, '🎉'.repeat(200))[0].text]).toHaveLength(120);
  let many = lines;
  for (let i = 0; i < 80; i++) many = addToChat(many, anna, `Message ${i}`);
  expect(many).toHaveLength(50);
  expect(many.at(-1)).toMatchObject({ id: 81, text: 'Message 79' });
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

it('gives every player their own colour', () => {
  const room = withComputer(roomWith('Anna', 'Ravi'));
  expect(room.players.map((p) => p.look?.colour)).toEqual([0, 1, 2]);
  const changed = withLook(room, room.players[0].id, { picture: 3, colour: 5 });
  expect(changed.players[0].look).toEqual({ picture: 3, colour: 5 });
  const taken = withLook(changed, room.players[1].id, { picture: 1, colour: 5 });
  expect(taken.players[1].look).toEqual({ picture: 1, colour: 0 });
  const joined = join(taken, 'Mia', keyOf('Mia'), { picture: 2, colour: 2 });
  expect(joined).toMatchObject({ player: { look: { picture: 2, colour: 1 } } });
});

it('only accepts known looks and lengths', () => {
  const read = (message: object) => readMessage(JSON.stringify(message));
  expect(read({ type: 'look', look: { picture: 99, colour: 1 } })).toBeNull();
  expect(read({ type: 'look', look: { picture: 0, colour: 'length' } })).toBeNull();
  expect(read({ type: 'look', look: { picture: 0, colour: 1 } })).not.toBeNull();
  expect(read({ type: 'length', length: 7 })).toBeNull();
  expect(read({ type: 'length', length: null })).toEqual({
    type: 'length',
    length: null,
  });
});

it('only the empty seats of people can be taken back, with a new key', () => {
  const first = join(newRoom('ABCDE'), 'Yash', 'a'.repeat(20));
  if ('refused' in first) throw new Error(first.refused);
  const second = join(first.room, 'Anna', 'b'.repeat(20));
  if ('refused' in second) throw new Error(second.refused);
  const lobby = withComputer(second.room);
  const online = new Set([first.player.id]);
  expect(emptySeats(lobby, online)).toEqual([]);

  const room = { ...lobby, match: startIn(lobby) };
  const { id } = second.player;
  expect(emptySeats(room, online)).toEqual([{ id, name: 'Anna' }]);
  expect(isOnlyPerson(room, id)).toBe(false);
  const next = withKey(room, id, 'c'.repeat(20));
  expect(join(next, '', 'c'.repeat(20))).toMatchObject({ player: { id, name: 'Anna' } });
  expect(join(next, 'Anna', 'b'.repeat(20))).toEqual({ refused: 'started' });
});

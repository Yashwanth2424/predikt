import {
  CODE_LENGTH,
  CODE_LETTERS,
  MAX_PLAYERS,
  NAME_LENGTH,
  type ClientMessage,
  type RoomView,
} from '../src/online/protocol';

export interface Player {
  id: string;
  name: string;
  key: string;
}

export interface Room {
  code: string;
  players: Player[];
}

export type JoinResult = { room: Room; player: Player } | { refused: 'full' };

export const newRoom = (code: string): Room => ({ code, players: [] });

export const newCode = () =>
  [...crypto.getRandomValues(new Uint32Array(CODE_LENGTH))]
    .map((number) => CODE_LETTERS[number % CODE_LETTERS.length])
    .join('');

function freeName(players: Player[], wanted: string) {
  const name =
    wanted.replace(/\s+/g, ' ').trim().slice(0, NAME_LENGTH) ||
    `Player ${players.length + 1}`;
  const isTaken = (text: string) =>
    players.some((p) => p.name.toLowerCase() === text.toLowerCase());
  let result = name;
  for (let n = 2; isTaken(result); n++) {
    result = `${name.slice(0, NAME_LENGTH - 2).trim()} ${n}`;
  }
  return result;
}

// The key is a secret that only the player's own device knows. It gives them their seat back.
export function join(room: Room, name: string, key: string): JoinResult {
  const known = room.players.find((p) => p.key === key);
  if (known) return { room, player: known };
  if (room.players.length >= MAX_PLAYERS) return { refused: 'full' };
  const player = { id: crypto.randomUUID(), name: freeName(room.players, name), key };
  return { room: { ...room, players: [...room.players, player] }, player };
}

export const withoutPlayer = (room: Room, id: string): Room => ({
  ...room,
  players: room.players.filter((p) => p.id !== id),
});

export const hostOf = (room: Room, online: Set<string>) =>
  room.players.find((p) => online.has(p.id))?.id;

export function viewFor(room: Room, you: string, online: Set<string>): RoomView {
  const host = hostOf(room, online);
  return {
    code: room.code,
    you,
    players: room.players.map(({ id, name }) => ({
      id,
      name,
      isHost: id === host,
      isOnline: online.has(id),
    })),
  };
}

const isText = (value: unknown, limit: number): value is string =>
  typeof value === 'string' && value.length <= limit;

export function readMessage(text: string): ClientMessage | null {
  try {
    const message = JSON.parse(text) as Record<string, unknown> | null;
    switch (message?.type) {
      case 'join': {
        const { name, key } = message;
        const isValid = isText(name, 100) && isText(key, 64) && key.length >= 16;
        return isValid ? { type: 'join', name, key } : null;
      }
      case 'leave':
        return { type: 'leave' };
      case 'remove':
        return isText(message.id, 64) ? { type: 'remove', id: message.id } : null;
      default:
        return null;
    }
  } catch {
    return null;
  }
}

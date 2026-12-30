import { SUITS, type Card, type Suit } from './cards';
import { matchFor, startMatch, type Match, type Presence } from './match';
import {
  CHAT_LENGTH,
  CODE_LENGTH,
  CODE_LETTERS,
  COLOURS,
  LENGTHS,
  MAX_PLAYERS,
  NAME_LENGTH,
  PICTURES,
  REACTIONS,
  ROBOT_PICTURE,
  type ChatLine,
  type ClientMessage,
  type Look,
  type RoomView,
  type Seat,
} from './protocol';

interface Player {
  id: string;
  name: string;
  key: string;
  look?: Look;
  isComputer?: boolean;
}

export interface Room {
  code: string;
  players: Player[];
  length?: number | null;
  match: Match | null;
  expiresAt: number;
}

type JoinResult = { room: Room; player: Player } | { refused: 'full' | 'started' };

export const newRoom = (code: string): Room => ({
  code,
  players: [],
  match: null,
  expiresAt: 0,
});

export const newCode = () =>
  [...crypto.getRandomValues(new Uint32Array(CODE_LENGTH))]
    .map((number) => CODE_LETTERS[number % CODE_LETTERS.length])
    .join('');

// Counts whole characters, so an emoji is never cut in half.
const shorten = (text: string, length: number) =>
  [...text].slice(0, length).join('').trim();

const CHAT_LINES = 50;
// Invisible characters that could break or turn around the text of others.
const INVISIBLE = /[\p{Cc}\u200e\u200f\u202a-\u202e\u2066-\u2069]/gu;

export function addToChat(lines: ChatLine[], { id: from, name }: Player, text: string) {
  const visible = text.replace(/\s+/g, ' ').replace(INVISIBLE, '');
  const clean = shorten(visible.replace(/ +/g, ' ').trim(), CHAT_LENGTH);
  if (!clean) return lines;
  const id = (lines.at(-1)?.id ?? 0) + 1;
  return [...lines, { id, from, name, text: clean }].slice(-CHAT_LINES);
}

function freeName(players: Player[], wanted: string) {
  const name =
    shorten(wanted.replace(/\s+/g, ' ').trim(), NAME_LENGTH) ||
    `Player ${players.length + 1}`;
  // Everyone sees themselves as "You", so nobody else can have that name.
  const taken = new Set(['you', ...players.map((p) => p.name.toLowerCase())]);
  const isTaken = (text: string) => taken.has(text.toLowerCase());
  let result = name;
  for (let n = 2; isTaken(result); n++) {
    result = `${shorten(name, NAME_LENGTH - 2)} ${n}`;
  }
  return result;
}

// Two players never have the same colour, so the table stays easy to read.
function freeLook(players: Player[], { picture, colour }: Partial<Look>): Look {
  const taken = players.map((p) => p.look?.colour);
  const isFree = (c: number) => !taken.includes(c);
  const first = COLOURS.findIndex((_, c) => isFree(c));
  return {
    picture: picture ?? 0,
    colour: colour !== undefined && isFree(colour) ? colour : first,
  };
}

export const withLook = (room: Room, id: string, look: Look): Room => ({
  ...room,
  players: room.players.map((player) =>
    player.id === id
      ? {
          ...player,
          look: freeLook(
            room.players.filter((p) => p !== player),
            look,
          ),
        }
      : player,
  ),
});

// The key is a secret that only the player's own device knows. It gives them their seat back.
export function join(
  room: Room,
  name: string,
  key: string,
  look?: Look | null,
): JoinResult {
  const known = room.players.find((p) => !p.isComputer && p.key === key);
  if (known) return { room, player: known };
  if (room.match && room.match.phase !== 'over') return { refused: 'started' };
  if (room.players.length >= MAX_PLAYERS) return { refused: 'full' };
  const player = {
    id: crypto.randomUUID(),
    name: freeName(room.players, name),
    key,
    look: freeLook(room.players, look ?? {}),
  };
  return { room: { ...room, players: [...room.players, player] }, player };
}

const isKey = (value: unknown): value is string =>
  isText(value, 64) && value.length >= 16;

const people = (room: Room) => room.players.filter((p) => !p.isComputer);

// Seats that someone can ask for from another device.
export const emptySeats = (room: Room, online: Set<string>): Seat[] =>
  room.match && room.match.phase !== 'over'
    ? people(room)
        .filter((p) => !online.has(p.id))
        .map(({ id, name }) => ({ id, name }))
    : [];

export const isOnlyPerson = (room: Room, id: string) =>
  people(room).every((p) => p.id === id);

export const withKey = (room: Room, id: string, key: string): Room => ({
  ...room,
  players: room.players.map((p) => (p.id === id ? { ...p, key } : p)),
});

const COMPUTER_NAMES = ['Nova', 'Pixel', 'Byte', 'Chip', 'Luna'];

export function withComputer(room: Room): Room {
  const isFree = (name: string) => room.players.every((p) => p.name !== name);
  const name = freeName(room.players, COMPUTER_NAMES.find(isFree) ?? 'Nova');
  const look = freeLook(room.players, { picture: ROBOT_PICTURE });
  const player = { id: crypto.randomUUID(), name, key: '', look, isComputer: true };
  return { ...room, players: [...room.players, player] };
}

export const withoutPlayer = (room: Room, id: string): Room => ({
  ...room,
  players: room.players.filter((p) => p.id !== id),
});

export const startIn = ({ players, length }: Room) =>
  startMatch(
    players.map(({ id, name, look, isComputer }) => ({ id, name, look, isComputer })),
    undefined,
    length,
  );

export const hostOf = (room: Room, online: Set<string>) =>
  room.players.find((p) => online.has(p.id))?.id;

export const presenceOf = (room: Room, online: Set<string>): Presence => ({
  online: new Set([
    ...online,
    ...room.players.filter((p) => p.isComputer).map((p) => p.id),
  ]),
  members: new Set(room.players.map((p) => p.id)),
});

export const seatOf = (room: Room, id: string) =>
  room.match?.seats.findIndex((seat) => seat.id === id) ?? -1;

export function viewFor(
  room: Room,
  you: string,
  online: Set<string>,
  now: number,
): RoomView {
  const host = hostOf(room, online);
  const seat = seatOf(room, you);
  return {
    code: room.code,
    you,
    players: room.players.map(({ id, name, look, isComputer = false }, i) => ({
      id,
      look: look ?? { picture: 0, colour: i },
      name,
      isComputer,
      isHost: id === host,
      isOnline: isComputer || online.has(id),
    })),
    length: room.length ?? null,
    match:
      room.match && seat >= 0
        ? matchFor(room.match, seat, presenceOf(room, online), now)
        : null,
  };
}

const isText = (value: unknown, limit: number): value is string =>
  typeof value === 'string' && value.length <= limit;

const isIndexOf = (list: unknown[], value: unknown): value is number =>
  Number.isInteger(value) && list[value as number] !== undefined;

export function readLook(value: unknown): Look | null {
  const { picture, colour } = (value ?? {}) as Partial<Look>;
  const isValid = isIndexOf(PICTURES, picture) && isIndexOf(COLOURS, colour);
  return isValid ? { picture, colour } : null;
}

export function readMessage(text: string): ClientMessage | null {
  try {
    const message = JSON.parse(text) as Record<string, unknown> | null;
    switch (message?.type) {
      case 'join': {
        const { name, key } = message;
        const isValid = isText(name, 100) && isKey(key);
        return isValid ? { type: 'join', name, key, look: readLook(message.look) } : null;
      }
      case 'claim': {
        const { id, key } = message;
        return isText(id, 64) && isKey(key) ? { type: 'claim', id, key } : null;
      }
      case 'answer':
        return isText(message.id, 64)
          ? { type: 'answer', id: message.id, isOk: message.isOk === true }
          : null;
      case 'look': {
        const look = readLook(message.look);
        return look && { type: 'look', look };
      }
      case 'length': {
        const length = message.length as number | null;
        return length === null || LENGTHS.includes(length)
          ? { type: 'length', length }
          : null;
      }
      case 'leave':
      case 'start':
      case 'addComputer':
      case 'endGame':
      case 'ready':
        return { type: message.type };
      case 'chooseTrump':
        return SUITS.includes(message.suit as Suit)
          ? { type: 'chooseTrump', suit: message.suit as Suit }
          : null;
      case 'predict':
        return typeof message.tricks === 'number'
          ? { type: 'predict', tricks: message.tricks }
          : null;
      case 'react':
        return isIndexOf(REACTIONS, message.emoji)
          ? { type: 'react', emoji: message.emoji }
          : null;
      case 'chat':
        return isText(message.text, 500) ? { type: 'chat', text: message.text } : null;
      case 'play':
        return isText(message.card, 3)
          ? { type: 'play', card: message.card as Card }
          : null;
      case 'remove':
        return isText(message.id, 64) ? { type: 'remove', id: message.id } : null;
      default:
        return null;
    }
  } catch {
    return null;
  }
}

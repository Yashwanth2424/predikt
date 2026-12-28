import { SUITS, type Card, type Suit } from '../src/game/cards';
import {
  CHAT_LENGTH,
  CODE_LENGTH,
  CODE_LETTERS,
  MAX_PLAYERS,
  NAME_LENGTH,
  REACTIONS,
  type ChatLine,
  type ClientMessage,
  type RoomView,
} from '../src/online/protocol';
import { matchFor, type Match, type Presence } from './match';

interface Player {
  id: string;
  name: string;
  key: string;
  isComputer?: boolean;
}

export interface Room {
  code: string;
  players: Player[];
  match: Match | null;
  expiresAt: number;
}

export type JoinResult = { room: Room; player: Player } | { refused: 'full' | 'started' };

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

// The key is a secret that only the player's own device knows. It gives them their seat back.
export function join(room: Room, name: string, key: string): JoinResult {
  const known = room.players.find((p) => !p.isComputer && p.key === key);
  if (known) return { room, player: known };
  if (room.match && room.match.phase !== 'over') return { refused: 'started' };
  if (room.players.length >= MAX_PLAYERS) return { refused: 'full' };
  const player = { id: crypto.randomUUID(), name: freeName(room.players, name), key };
  return { room: { ...room, players: [...room.players, player] }, player };
}

const COMPUTER_NAMES = ['Nova', 'Pixel', 'Byte', 'Chip', 'Luna'];

export function withComputer(room: Room): Room {
  const isFree = (name: string) => room.players.every((p) => p.name !== name);
  const name = freeName(room.players, COMPUTER_NAMES.find(isFree) ?? 'Nova');
  const player = { id: crypto.randomUUID(), name, key: '', isComputer: true };
  return { ...room, players: [...room.players, player] };
}

export const withoutPlayer = (room: Room, id: string): Room => ({
  ...room,
  players: room.players.filter((p) => p.id !== id),
});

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
    players: room.players.map(({ id, name, isComputer = false }) => ({
      id,
      name,
      isComputer,
      isHost: id === host,
      isOnline: isComputer || online.has(id),
    })),
    match:
      room.match && seat >= 0
        ? matchFor(room.match, seat, presenceOf(room, online), now)
        : null,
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
      case 'react': {
        const emoji = message.emoji as number;
        return Number.isInteger(emoji) && REACTIONS[emoji]
          ? { type: 'react', emoji }
          : null;
      }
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

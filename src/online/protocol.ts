export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 6;
export const NAME_LENGTH = 14;
export const CODE_LENGTH = 5;

// Without I, L and O, which are easy to mix up when someone reads the code aloud.
export const CODE_LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ';

export interface PlayerView {
  id: string;
  name: string;
  isHost: boolean;
  isOnline: boolean;
}

export interface RoomView {
  code: string;
  you: string;
  players: PlayerView[];
}

export type RefusedReason = 'missing' | 'full' | 'removed';

export type ClientMessage =
  | { type: 'join'; name: string; key: string }
  | { type: 'leave' }
  | { type: 'remove'; id: string };

export type ServerMessage =
  { type: 'room'; room: RoomView } | { type: 'refused'; reason: RefusedReason };

export const cleanCode = (text: string) =>
  [...text.toUpperCase()]
    .filter((letter) => CODE_LETTERS.includes(letter))
    .join('')
    .slice(0, CODE_LENGTH);

export const isCode = (text: string) =>
  text.length === CODE_LENGTH && cleanCode(text) === text;

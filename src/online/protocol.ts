import type { Card, Suit } from '../game/cards';
import type { RoundScore } from '../game/scores';

export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 6;
export const NAME_LENGTH = 14;
export const CODE_LENGTH = 5;

// Without I, L and O, which are easy to mix up when someone reads the code aloud.
export const CODE_LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ';

interface PlayerView {
  id: string;
  name: string;
  isHost: boolean;
  isOnline: boolean;
  isComputer: boolean;
}

export interface RoomView {
  code: string;
  you: string;
  players: PlayerView[];
  match: MatchView | null;
}

export type Phase = 'trump' | 'predict' | 'play' | 'trick' | 'result' | 'over';

export interface PlayedCard {
  player: number;
  card: Card;
  index: number;
}

interface MatchPlayer {
  id: string;
  name: string;
  status: 'here' | 'away' | 'left';
  isComputer: boolean;
}

export interface TrickView {
  table: PlayedCard[];
  winner: number;
}

// Player 0 is always the person who receives this. Nobody receives another person's hand.
export interface MatchView {
  players: MatchPlayer[];
  phase: Phase;
  round: number;
  rounds: number;
  dealer: number;
  turn: number;
  hand: Card[];
  playable: Card[];
  turnedUp: Card | null;
  trump: Suit | null;
  predictions: (number | null)[];
  forbidden: number | null;
  table: PlayedCard[];
  wins: number[];
  winner: number | null;
  lastTrick: TrickView | null;
  ready: boolean[];
  scores: RoundScore[];
  timeLeft: number | null;
  turnTime: number;
}

export type Move =
  | { type: 'chooseTrump'; suit: Suit }
  | { type: 'predict'; tricks: number }
  | { type: 'play'; card: Card }
  | { type: 'ready' };

export const CHAT_LENGTH = 120;

export interface ChatLine {
  id: number;
  from: string;
  name: string;
  text: string;
}

export const REACTIONS = ['😂', '👏', '😱', '😭', '🔥', '🎉'];

export type RefusedReason = 'missing' | 'full' | 'started' | 'removed';

export type ClientMessage =
  | { type: 'join'; name: string; key: string }
  | { type: 'leave' }
  | { type: 'remove'; id: string }
  | { type: 'start' }
  | { type: 'addComputer' }
  | { type: 'endGame' }
  | { type: 'react'; emoji: number }
  | { type: 'chat'; text: string }
  | Move;

// Reactions and chat come together with the room, so every version of the app understands them.
interface RoomMessage {
  type: 'room';
  room: RoomView;
  reaction?: { player: number; emoji: number };
  chat?: { lines: ChatLine[]; isNew: boolean };
}

export type ServerMessage = RoomMessage | { type: 'refused'; reason: RefusedReason };

export const cleanCode = (text: string) =>
  [...text.toUpperCase()]
    .filter((letter) => CODE_LETTERS.includes(letter))
    .join('')
    .slice(0, CODE_LENGTH);

export const isCode = (text: string) =>
  text.length === CODE_LENGTH && cleanCode(text) === text;

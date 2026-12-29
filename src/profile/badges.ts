import type { Level } from '../computer/levels';
import type { RoundScore } from '../game/scores';
import { totals } from '../game/scores';

export interface PlayedGame {
  id: string;
  date: number;
  withFriends: boolean;
  level?: Level;
  totals: number[];
  // Missing for a few old games that were saved without their rounds.
  scores?: RoundScore[];
}

// What is known after the game was counted.
export interface Progress {
  games: number;
  gamesWithFriends: number;
  longestStreak: number;
}

export const hasWonGame = ({ totals }: PlayedGame) => totals[0] === Math.max(...totals);

const isExact = ({ said, won }: RoundScore) => said[0] === won[0];

function wasLastAtHalfTime({ scores, totals: { length } }: PlayedGame) {
  if (!scores) return false;
  const half = totals(scores.slice(0, Math.floor(scores.length / 2)), length);
  return half[0] === Math.min(...half) && half[0] < Math.max(...half);
}

interface Badge {
  id: string;
  icon: string;
  name: string;
  how: string;
  goal?: number;
  isEarned: (game: PlayedGame, progress: Progress) => boolean;
}

const gamesWithFriends = (goal: number) => ({
  how: `Finish ${goal} games with friends`,
  goal,
  isEarned: (_: PlayedGame, progress: Progress) => progress.gamesWithFriends >= goal,
});

export const BADGES: Badge[] = [
  {
    id: 'first',
    icon: '🎬',
    name: 'First Deal',
    how: 'Finish your first game',
    isEarned: (_, { games }) => games >= 1,
  },
  {
    id: 'sharp',
    icon: '🎯',
    name: 'Sharp Eye',
    how: '5 exact predictions in a row',
    isEarned: (_, { longestStreak }) => longestStreak >= 5,
  },
  {
    id: 'oracle',
    icon: '🔮',
    name: 'True Oracle',
    how: 'Every prediction right in one game',
    isEarned: ({ scores = [] }) => scores.length > 0 && scores.every(isExact),
  },
  {
    id: 'zero',
    icon: '🧘',
    name: 'Zero Hero',
    how: 'Predict 0 and win 0 with 8 or more cards',
    isEarned: ({ scores = [] }) =>
      scores.some((s) => s.round >= 8 && s.said[0] === 0 && isExact(s)),
  },
  {
    id: 'big',
    icon: '🚀',
    name: 'Big Call',
    how: 'Predict 5 or more and get it right',
    isEarned: ({ scores = [] }) => scores.some((s) => s.said[0] >= 5 && isExact(s)),
  },
  {
    id: 'comeback',
    icon: '🔄',
    name: 'Comeback',
    how: 'Win after being last at half-time',
    isEarned: (game) => hasWonGame(game) && wasLastAtHalfTime(game),
  },
  {
    id: 'machine',
    icon: '🤖',
    name: 'Machine Beater',
    how: 'Win against Hard computer players',
    isEarned: (game) => game.level === 'hard' && hasWonGame(game),
  },
  { id: 'regular', icon: '🃏', name: 'Regular', ...gamesWithFriends(10) },
  { id: 'veteran', icon: '🎖️', name: 'Veteran', ...gamesWithFriends(50) },
  { id: 'legend', icon: '👑', name: 'Legend', ...gamesWithFriends(100) },
];

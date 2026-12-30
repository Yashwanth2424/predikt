import type { Level } from '../computer/levels';
import type { MatchView } from '../game/protocol';
import { totals, type RoundScore } from '../game/scores';
import { gameId, loadHistory, type PastGame } from '../match/history';
import { createStore } from '../utils/storage';
import { BADGES, hasWonGame, type PlayedGame } from './badges';

export interface Tally {
  games: number;
  won: number;
  points: number;
  best: number | null;
  rounds: number;
  exact: number;
}

interface Stats {
  friends: Tally;
  computer: Tally;
  streak: number;
  // The game in which I got a badge, so the final scores can show it.
  badges: Record<string, { date: number; game: string }>;
  counted: string[];
  hasOldGames: boolean;
}

const KEEP_IDS = 30;
const EMPTY: Tally = { games: 0, won: 0, points: 0, best: null, rounds: 0, exact: 0 };

const repair = (stats: Stats): Stats => ({
  ...stats,
  friends: { ...EMPTY, ...stats.friends },
  computer: { ...EMPTY, ...stats.computer },
  badges: stats.badges ?? {},
  counted: Array.isArray(stats.counted) ? stats.counted : [],
});

const store = createStore<Stats>(
  'predikt-stats',
  {
    friends: EMPTY,
    computer: EMPTY,
    streak: 0,
    badges: {},
    counted: [],
    hasOldGames: false,
  },
  repair,
);

function addTo(tally: Tally, game: PlayedGame, exact: number): Tally {
  const points = game.totals[0];
  return {
    games: tally.games + 1,
    won: tally.won + (hasWonGame(game) ? 1 : 0),
    points: tally.points + points,
    best: Math.max(tally.best ?? points, points),
    rounds: tally.rounds + (game.scores?.length ?? 0),
    exact: tally.exact + exact,
  };
}

function count(game: PlayedGame) {
  const stats = store.get();
  if (stats.counted.includes(game.id)) return;

  let { streak } = stats;
  let longestStreak = streak;
  let exact = 0;
  for (const { said, won } of game.scores ?? []) {
    streak = said[0] === won[0] ? streak + 1 : 0;
    longestStreak = Math.max(longestStreak, streak);
    if (streak) exact++;
  }

  const kind = game.withFriends ? 'friends' : 'computer';
  const next = { ...stats, [kind]: addTo(stats[kind], game, exact) };
  const progress = {
    games: next.friends.games + next.computer.games,
    gamesWithFriends: next.friends.games,
    longestStreak,
  };
  const badges = { ...stats.badges };
  for (const { id, isEarned } of BADGES) {
    if (!badges[id] && isEarned(game, progress)) {
      badges[id] = { date: game.date, game: game.id };
    }
  }
  const counted = [game.id, ...stats.counted].slice(0, KEEP_IDS);
  store.set({ ...next, streak, badges, counted });
}

// The id of an old game holds its rounds, like "You,Nova,Pixel 100010 ...".
// From 10 tricks on the numbers can't be told apart any more.
function roundsOf({ id, rounds, players }: PastGame): RoundScore[] | undefined {
  const texts = id.split(' ').slice(-rounds);
  if (texts.some((text) => text.length !== players.length * 2)) return undefined;
  return texts.map((text, i) => {
    const numbers = [...text].map(Number);
    return {
      round: i + 1,
      said: numbers.slice(0, players.length),
      won: numbers.slice(players.length),
    };
  });
}

export function loadStats() {
  if (!store.get().hasOldGames) {
    store.set({ hasOldGames: true });
    for (const game of loadHistory().reverse()) {
      const { id, date, isAlone, players } = game;
      const points = players.map(({ total }) => total);
      const scores = roundsOf(game);
      count({ id, date, withFriends: !isAlone, totals: points, scores });
    }
  }
  return store.get();
}

// Counts a finished game once and returns the badges that I got in it.
export function countGame(match: MatchView, level?: Level, date = Date.now()) {
  const { players, scores, rounds } = match;
  if (scores.length !== rounds) return [];
  loadStats();
  const id = gameId(match);
  const withFriends = players.some((player, p) => p > 0 && !player.isComputer);
  count({ id, date, withFriends, level, totals: totals(scores, players.length), scores });
  const { badges } = store.get();
  return BADGES.filter((badge) => badges[badge.id]?.game === id);
}

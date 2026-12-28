import { totals } from '../game/scores';
import { namesOf } from './match/texts';
import type { Look, MatchView } from './protocol';

const KEY = 'predikt-history';
const KEEP = 10;

export interface PastGame {
  id: string;
  date: number;
  isAlone: boolean;
  rounds: number;
  players: { name: string; look: Look; total: number }[];
}

export function loadHistory(): PastGame[] {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? '[]') as PastGame[];
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function save(games: PastGame[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(games));
  } catch {
    // Without storage there is just no history.
  }
}

export const deleteHistory = () => save([]);

export function addToHistory(match: MatchView, isAlone: boolean, date = Date.now()) {
  const { players, scores, rounds } = match;
  if (scores.length !== rounds) return;
  const names = namesOf(match);
  const points = totals(scores, players.length);
  // Every prediction and trick of a game, so opening the final scores again adds nothing.
  const id = [
    names.join(),
    ...scores.map(({ said, won }) => [...said, ...won].join('')),
  ].join(' ');
  const games = loadHistory();
  if (games.some((game) => game.id === id)) return;
  const result = players.map(({ look }, p) => ({
    name: names[p],
    look,
    total: points[p],
  }));
  save([{ id, date, isAlone, rounds, players: result }, ...games].slice(0, KEEP));
}

export const hasWon = ({ players }: PastGame, player: number) =>
  players[player].total === Math.max(...players.map((p) => p.total));

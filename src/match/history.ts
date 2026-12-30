import type { Look, MatchView } from '../game/protocol';
import { totals } from '../game/scores';
import { load, save } from '../utils/storage';
import { namesOf } from './texts';

const KEY = 'predikt-history';
const KEEP = 10;

export interface PastGame {
  id: string;
  date: number;
  isAlone: boolean;
  rounds: number;
  players: { name: string; look: Look; total: number }[];
}

export function loadHistory() {
  const games = load<PastGame[]>(KEY, []);
  return Array.isArray(games) ? games : [];
}

export const deleteHistory = () => save(KEY, []);

// Every prediction and trick of a game, so the same game is never counted twice.
export const gameId = (match: MatchView) =>
  [
    namesOf(match).join(),
    ...match.scores.map(({ said, won }) => [...said, ...won].join('')),
  ].join(' ');

export function addToHistory(match: MatchView, isAlone: boolean, date = Date.now()) {
  const { players, scores, rounds } = match;
  if (scores.length !== rounds) return;
  const names = namesOf(match);
  const points = totals(scores, players.length);
  const id = gameId(match);
  const games = loadHistory();
  if (games.some((game) => game.id === id)) return;
  const result = players.map(({ look }, p) => ({
    name: names[p],
    look,
    total: points[p],
  }));
  save(KEY, [{ id, date, isAlone, rounds, players: result }, ...games].slice(0, KEEP));
}

export const hasWon = ({ players }: PastGame, player: number) =>
  players[player].total === Math.max(...players.map((p) => p.total));

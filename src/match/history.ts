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

export const loadHistory = () => load<PastGame[]>(KEY, []);

export const deleteHistory = () => save(KEY, []);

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
  save(KEY, [{ id, date, isAlone, rounds, players: result }, ...games].slice(0, KEEP));
}

export const hasWon = ({ players }: PastGame, player: number) =>
  players[player].total === Math.max(...players.map((p) => p.total));

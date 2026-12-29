import { beforeEach, expect, test, vi } from 'vitest';
import { goOn, newComputerGame, viewOf, waitTime, withMove } from '../computer/game';
import type { MatchView } from '../game/protocol';
import { addToHistory, hasWon, loadHistory } from './history';

beforeEach(() => {
  const store = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => store.set(key, value),
  });
});

function playedGame(): MatchView {
  let room = newComputerGame('', null, 2, 5);
  while (room.match?.phase !== 'over') {
    const { phase, forbidden, playable } = viewOf(room)!;
    if (waitTime(room) !== null) room = goOn(room);
    else if (phase === 'trump') room = withMove(room, { type: 'chooseTrump', suit: 'r' });
    else if (phase === 'play') room = withMove(room, { type: 'play', card: playable[0] });
    else if (phase === 'result') room = withMove(room, { type: 'ready' });
    else room = withMove(room, { type: 'predict', tricks: forbidden === 0 ? 1 : 0 });
  }
  return viewOf(room)!;
}

test('keeps a finished game once, with a winner', () => {
  const match = playedGame();
  addToHistory(match, true, 1);
  addToHistory(match, true, 2);
  const games = loadHistory();
  expect(games).toHaveLength(1);
  expect(games[0]).toMatchObject({ date: 1, isAlone: true, rounds: 5 });
  expect(games[0].players.map((p) => p.name)).toEqual(['You', 'Nova', 'Pixel']);
  expect(games[0].players.some((_, p) => hasWon(games[0], p))).toBe(true);
});

test('keeps only the last 10 games, the newest first', () => {
  for (let i = 1; i <= 12; i++) addToHistory(playedGame(), true, i);
  expect(loadHistory().map((game) => game.date)).toEqual([
    12, 11, 10, 9, 8, 7, 6, 5, 4, 3,
  ]);
});

test('ignores a game that was stopped early', () => {
  const match = playedGame();
  addToHistory({ ...match, scores: match.scores.slice(1) }, true);
  expect(loadHistory()).toEqual([]);
});

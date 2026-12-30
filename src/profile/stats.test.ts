import { beforeEach, expect, test, vi } from 'vitest';
import type { MatchView } from '../game/protocol';
import type { RoundScore } from '../game/scores';

beforeEach(() => {
  const store = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => store.set(key, value),
  });
  vi.resetModules();
});

const look = { picture: 0, colour: 0 };

function finished(scores: [said: number[], won: number[]][], friend = 'Ravi') {
  const players = ['Me', friend, 'Nova'].map((name) => ({
    name,
    look,
    isComputer: name === 'Nova' || name === 'Pixel',
  }));
  const rounds: RoundScore[] = scores.map(([said, won], i) => ({
    round: i + 1,
    said,
    won,
  }));
  return { players, scores: rounds, rounds: rounds.length } as unknown as MatchView;
}

const idsOf = (badges: { id: string }[]) => badges.map(({ id }) => id);

test('counts a finished game once and shows its badges again', async () => {
  const { countGame, loadStats } = await import('./stats');
  const match = finished([
    [
      [1, 1, 0],
      [1, 0, 0],
    ],
    [
      [0, 1, 0],
      [0, 2, 0],
    ],
  ]);
  expect(idsOf(countGame(match))).toEqual(['first', 'oracle']);
  expect(idsOf(countGame(match))).toEqual(['first', 'oracle']);
  expect(loadStats().friends).toEqual({
    games: 1,
    won: 1,
    points: 50,
    best: 50,
    rounds: 2,
    exact: 2,
  });
  expect(loadStats().computer.games).toBe(0);
});

test('a win against hard computer players after being last', async () => {
  const { countGame, loadStats } = await import('./stats');
  const match = finished(
    [
      [
        [1, 1, 0],
        [0, 1, 0],
      ],
      [
        [2, 1, 1],
        [2, 0, 0],
      ],
    ],
    'Pixel',
  );
  expect(idsOf(countGame(match, 'hard'))).toEqual(['first', 'comeback', 'machine']);
  expect(loadStats().computer).toMatchObject({ games: 1, won: 1, points: 30, exact: 1 });
});

test('exact predictions in a row go on in the next game', async () => {
  const { countGame } = await import('./stats');
  const exact: [number[], number[]] = [
    [0, 1, 0],
    [0, 1, 0],
  ];
  const wrong: [number[], number[]] = [
    [1, 1, 0],
    [0, 1, 0],
  ];
  expect(idsOf(countGame(finished([wrong, exact, exact, exact])))).toEqual(['first']);
  expect(idsOf(countGame(finished([exact, exact, wrong])))).toEqual(['sharp']);
});

test('ten games with friends make a regular', async () => {
  const { countGame } = await import('./stats');
  const play = (i: number) =>
    countGame(
      finished(
        [
          [
            [1, 0, 1],
            [0, 1, 0],
          ],
        ],
        `Friend ${i}`,
      ),
    );
  for (let i = 1; i < 10; i++) expect(idsOf(play(i))).not.toContain('regular');
  expect(idsOf(play(10))).toEqual(['regular']);
});

test('games from before the statistics are counted too', async () => {
  const players = (points: number[]) =>
    points.map((total, i) => ({ name: ['You', 'Anna B', 'Nova'][i], look, total }));
  const short = {
    id: 'You,Anna B,Nova 100010 010020',
    date: 1,
    isAlone: false,
    rounds: 2,
    players: players([10, 5, 0]),
  };
  const long = { ...short, id: 'You,Anna B,Nova 1000100', rounds: 1, date: 2 };
  localStorage.setItem('predikt-history', JSON.stringify([long, short]));
  const { loadStats } = await import('./stats');
  expect(loadStats().friends).toMatchObject({ games: 2, won: 2, points: 20, rounds: 2 });
  expect(loadStats().friends.exact).toBe(1);
  expect(Object.keys(loadStats().badges)).toEqual(['first', 'comeback']);
});

test('damaged statistics are repaired and good values stay', async () => {
  const computer = { games: 7, won: 3, points: 640, best: 180, rounds: 60, exact: 34 };
  const saved = { friends: { games: 2 }, computer, streak: 4, counted: 5, badges: null };
  localStorage.setItem('predikt-stats', JSON.stringify({ ...saved, hasOldGames: true }));
  const { loadStats } = await import('./stats');
  expect(loadStats()).toEqual({
    friends: { games: 2, won: 0, points: 0, best: null, rounds: 0, exact: 0 },
    computer,
    streak: 4,
    badges: {},
    counted: [],
    hasOldGames: true,
  });
});

test('missing statistics do not remove the badges', async () => {
  const badges = { first: { date: 1, game: 'x' } };
  localStorage.setItem(
    'predikt-stats',
    JSON.stringify({ friends: null, badges, counted: ['x'], hasOldGames: true }),
  );
  const { loadStats } = await import('./stats');
  expect(loadStats()).toMatchObject({ friends: { games: 0 }, badges, counted: ['x'] });
});

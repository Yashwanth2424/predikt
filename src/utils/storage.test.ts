import { beforeEach, expect, test, vi } from 'vitest';
import { loadGame } from '../helper/storage';
import { newGame } from '../helper/game';
import { loadHistory } from '../match/history';
import { load } from './storage';

beforeEach(() => {
  const saved = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => saved.get(key) ?? null,
    setItem: (key: string, value: string) => saved.set(key, value),
  });
});

test('a good value is loaded', () => {
  localStorage.setItem('key', '{"a":1}');
  expect(load('key', {})).toEqual({ a: 1 });
});

test.each(['null', '{broken', ''])('the fallback is used for "%s"', (text) => {
  localStorage.setItem('key', text);
  expect(load('key', 'fallback')).toBe('fallback');
});

test('the fallback is used when nothing was saved', () => {
  expect(load('key', 'fallback')).toBe('fallback');
});

test.each(['null', '{"a":1}', '"text"'])(
  'the history %s becomes an empty list',
  (text) => {
    localStorage.setItem('predikt-history', text);
    expect(loadHistory()).toEqual([]);
  },
);

test('the helper starts again after an unknown step or a damaged list', () => {
  localStorage.setItem('trick-helper', JSON.stringify({ ...newGame, step: 'pause' }));
  expect(loadGame()).toEqual(newGame);
  localStorage.setItem('trick-helper', JSON.stringify({ ...newGame, scores: null }));
  expect(loadGame()).toEqual(newGame);
  localStorage.setItem('trick-helper', JSON.stringify({ ...newGame, players: 5 }));
  expect(loadGame().players).toBe(5);
});

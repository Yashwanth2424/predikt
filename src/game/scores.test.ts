import { expect, it } from 'vitest';
import { explainPoints, points, scoreProblem, totals } from './scores';

it('gives 20 points plus 10 per trick for an exact prediction', () => {
  expect(points(0, 0)).toBe(20);
  expect(points(2, 2)).toBe(40);
  expect(points(3, 3)).toBe(50);
});

it('takes 10 points for every trick off', () => {
  expect(points(3, 4)).toBe(-10);
  expect(points(5, 1)).toBe(-40);
  expect(points(4, 3)).toBe(-10);
  expect(points(1, 4)).toBe(-30);
});

it('explains how the points come together', () => {
  expect(explainPoints(2, 2)).toContain('2 × 10');
  expect(explainPoints(3, 4)).toMatch(/^1 trick off/);
  expect(explainPoints(5, 1)).toMatch(/^4 tricks off/);
});

it('adds up the points of all rounds', () => {
  const scores = [
    { round: 1, said: [0, 1, 1], won: [0, 1, 0] },
    { round: 2, said: [1, 0, 0], won: [1, 0, 1] },
  ];
  expect(totals(scores, 3)).toEqual([50, 50, -20]);
});

it('finds rounds that cannot be right', () => {
  expect(scoreProblem({ round: 3, said: [1, 1, 0], won: [1, 1, 0] })).toBe(
    'Tricks won: 2 of 3',
  );
  expect(scoreProblem({ round: 3, said: [1, 1, 1], won: [1, 1, 1] })).toContain(
    "can't add up",
  );
  expect(scoreProblem({ round: 3, said: [1, 1, 0], won: [1, 1, 1] })).toBe('');
});

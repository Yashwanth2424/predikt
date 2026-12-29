import { expect, test } from 'vitest';
import { move, startMatch, timeUp, type Match } from '../game/match';
import { totals } from '../game/scores';
import { moveOf, type Level } from './levels';

const IDS = ['0', '1', '2'];
const presence = { online: new Set(IDS), members: new Set(IDS) };

function playGame(levels: Level[]) {
  const seats = IDS.map((id) => ({ id, name: id, isComputer: true }));
  let match: Match = startMatch(seats, undefined, 10);
  while (match.phase !== 'over') {
    const action = moveOf(match, levels[match.turn], presence);
    const next = action && move(match, match.turn, action, presence);
    if (action) expect(next).not.toBeNull();
    match = next ?? timeUp(match);
  }
  return totals(match.scores, IDS.length);
}

test('hard players get more points than easy players', () => {
  let difference = 0;
  for (let i = 0; i < 12; i++) {
    const [hard, , easy] = playGame(['hard', 'normal', 'easy']);
    difference += hard - easy;
  }
  expect(difference).toBeGreaterThan(0);
}, 60_000);

test('the level never changes what a person does', () => {
  const seats = IDS.map((id) => ({ id, name: id }));
  expect(moveOf(startMatch(seats), 'hard', presence)).toBeNull();
});

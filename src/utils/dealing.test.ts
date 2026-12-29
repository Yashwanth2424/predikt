import { expect, test } from 'vitest';
import { withDeadline, startMatch } from '../game/match';
import { dealTime } from './dealing';

// 420 ms to show the trump card, 1500 ms to read it and 420 ms to put it away.
const TRUMP_SHOWS = 2340;

test('nobody has to predict before the cards are dealt', () => {
  const ids = ['0', '1', '2'];
  const presence = { online: new Set(ids), members: new Set(ids) };
  const match = startMatch(ids.map((id) => ({ id, name: id, isComputer: true })));
  const firstMove = withDeadline(match, presence, 0).deadline ?? 0;
  for (const [cards, players] of [
    [1, 3],
    [20, 3],
    [15, 4],
    [10, 6],
  ]) {
    expect(dealTime(cards, players) + TRUMP_SHOWS).toBeLessThan(firstMove);
  }
});

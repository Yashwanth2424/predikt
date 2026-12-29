import { expect, it } from 'vitest';
import { roundsFor } from './cards';
import {
  continueIfReady,
  matchFor,
  move,
  startMatch,
  timeUp,
  TURN_TIME,
  withDeadline,
  type Match,
  type Presence,
} from './match';
import { sum } from './scores';

const seatsFor = (players: number) =>
  Array.from({ length: players }, (_, i) => ({ id: `id${i}`, name: `P${i}` }));

const everyone = (players: number): Presence => {
  const ids = new Set(seatsFor(players).map((s) => s.id));
  return { online: ids, members: ids };
};

const here = everyone(3);

const playing = (change: Partial<Match>): Match => ({
  ...startMatch(seatsFor(3)),
  phase: 'play',
  round: 2,
  dealer: 2,
  turn: 0,
  hands: [
    ['r5', 'g2'],
    ['r9', 'b1'],
    ['W', 'y4'],
  ],
  trump: 'b',
  predictions: [1, 0, 0],
  wins: [0, 0, 0],
  table: [],
  playedCount: 0,
  ...change,
});

it.each([3, 4, 5, 6])('plays a whole game with %i players', (players) => {
  let match = startMatch(seatsFor(players));
  const dealers = new Set<number>();
  for (let steps = 0; match.phase !== 'over'; steps++) {
    expect(steps).toBeLessThan(3000);
    const all = [...match.hands.flat(), ...match.table.map((t) => t.card)];
    expect(all.filter((c) => c === 'W').length).toBeLessThanOrEqual(4);
    const others = all.filter((c) => c.length > 1);
    expect(new Set(others).size).toBe(others.length);
    if (match.phase === 'predict' && match.predictions.every((p) => p === null)) {
      dealers.add(match.dealer);
      expect(match.hands.every((h) => h.length === match.round)).toBe(true);
    }
    match = timeUp(match);
  }
  expect(match.scores).toHaveLength(roundsFor(players));
  expect(dealers.size).toBe(players);
  for (const { round, said, won } of match.scores) {
    expect(sum(won)).toBe(round);
    expect(sum(said)).not.toBe(round);
  }
});

it('has no trump in the last round', () => {
  let match = startMatch(seatsFor(6));
  while (match.round < 10) match = timeUp(match);
  expect(match).toMatchObject({ turnedUp: null, trump: null });
  expect(match.phase).toBe('predict');
});

it('only accepts moves from the person whose turn it is', () => {
  const match = playing({});
  expect(move(match, 1, { type: 'play', card: 'r9' }, here)).toBeNull();
  expect(move(match, 0, { type: 'play', card: 'W' }, here)).toBeNull();
  expect(move(match, 0, { type: 'predict', tricks: 1 }, here)).toBeNull();
  expect(move(match, 0, { type: 'play', card: 'r5' }, here)?.turn).toBe(1);
});

it('makes players follow the colour, except after an Oracle', () => {
  const led = playing({ turn: 1, table: [{ player: 0, card: 'r5', index: 0 }] });
  expect(move(led, 1, { type: 'play', card: 'b1' }, here)).toBeNull();
  expect(move(led, 1, { type: 'play', card: 'r9' }, here)).not.toBeNull();
  const oracle = playing({
    turn: 1,
    table: [
      { player: 0, card: 'r5', index: 0 },
      { player: 2, card: 'W', index: 1 },
    ],
  });
  expect(move(oracle, 1, { type: 'play', card: 'b1' }, here)).not.toBeNull();
});

it('gives the trick to the winner, who leads the next one', () => {
  let match: Match | null = playing({});
  match = move(match, 0, { type: 'play', card: 'r5' }, here)!;
  match = move(match, 1, { type: 'play', card: 'r9' }, here)!;
  match = move(match, 2, { type: 'play', card: 'y4' }, here)!;
  expect(match).toMatchObject({ phase: 'trick', winner: 1, turn: 1, wins: [0, 1, 0] });
  expect(match.table).toHaveLength(3);
  const next = timeUp(match);
  expect(next).toMatchObject({ phase: 'play', table: [], turn: 1 });
  expect(matchFor(next, 1, here, 0).lastTrick).toMatchObject({
    winner: 0,
    table: [
      { player: 2, card: 'r5' },
      { player: 0, card: 'r9' },
      { player: 1, card: 'y4' },
    ],
  });
});

it('blocks the prediction that would add up to the number of tricks', () => {
  const match = playing({ phase: 'predict', turn: 2, predictions: [1, 0, null] });
  expect(move(match, 2, { type: 'predict', tricks: 1 }, here)).toBeNull();
  expect(move(match, 2, { type: 'predict', tricks: 3 }, here)).toBeNull();
  expect(move(match, 2, { type: 'predict', tricks: 2 }, here)).toMatchObject({
    phase: 'play',
    turn: 0,
  });
  expect(matchFor(match, 2, here, 0).forbidden).toBe(1);
  expect(matchFor(match, 0, here, 0).forbidden).toBeNull();
});

it('lets the dealer choose the trump colour after an Oracle', () => {
  const match = playing({ phase: 'trump', turn: 2, trump: null, turnedUp: 'W' });
  expect(move(match, 0, { type: 'chooseTrump', suit: 'g' }, here)).toBeNull();
  expect(move(match, 2, { type: 'chooseTrump', suit: 'g' }, here)).toMatchObject({
    trump: 'g',
    phase: 'predict',
    turn: 0,
  });
});

it('starts the next round when everyone who is here is ready', () => {
  const match = playing({ phase: 'result', ready: [false, false, false] });
  const oneAway = { ...here, online: new Set(['id0', 'id1']) };
  const first = move(match, 0, { type: 'ready' }, oneAway)!;
  expect(first.round).toBe(2);
  expect(move(first, 1, { type: 'ready' }, oneAway)?.round).toBe(3);
});

it('gives 45 seconds, and less when someone is away', () => {
  const match = playing({});
  expect(TURN_TIME).toBe(45_000);
  expect(withDeadline(match, here, 1000).deadline).toBe(46_000);
  const away = withDeadline(match, { ...here, online: new Set(['id1']) }, 1000);
  expect(away.deadline).toBeLessThan(15_000);
});

it('gives extra time while the cards are dealt', () => {
  const predictions = [null, null, null];
  const dealt = playing({ phase: 'predict', turnedUp: 'b12', predictions });
  expect(withDeadline(dealt, here, 0).deadline).toBe(TURN_TIME + 5000);
  const next = move(dealt, 0, { type: 'predict', tricks: 1 }, here)!;
  expect(withDeadline(next, here, 0).deadline).toBe(TURN_TIME);
});

it('does not wait for someone who drops out after a round', () => {
  const match = playing({ phase: 'result', ready: [true, true, false] });
  expect(continueIfReady(match, here)).toBe(match);
  const gone = { ...here, online: new Set(['id0', 'id1']) };
  expect(continueIfReady(match, gone).round).toBe(3);
  const nobodyReady = { ...match, ready: [false, false, false] };
  expect(continueIfReady(nobodyReady, gone)).toBe(nobodyReady);
});

it('lets computer players play by themselves and never waits for them', () => {
  const seats = seatsFor(3).map((seat, i) => ({ ...seat, isComputer: i > 0 }));
  const turn = playing({ seats, turn: 1 });
  expect(withDeadline(turn, here, 0).deadline).toBeLessThan(2000);
  const result = playing({ seats, phase: 'result', ready: [false, false, false] });
  expect(move(result, 0, { type: 'ready' }, here)?.round).toBe(3);
});

it('waits less for someone who let the time run out, until they play again', () => {
  const missed = timeUp(playing({}));
  const theirTurn = { ...missed, turn: 0, table: [] };
  expect(withDeadline(theirTurn, here, 0).deadline).toBe(15_000);
  const back = move(theirTurn, 0, { type: 'play', card: theirTurn.hands[0][0] }, here)!;
  expect(withDeadline({ ...back, turn: 0 }, here, 0).deadline).toBe(TURN_TIME);
});

it("plays a sensible card from the person's own hand when they are away", () => {
  const table = [
    { player: 1, card: 'r9', index: 0 },
    { player: 2, card: 'r3', index: 1 },
  ] satisfies Match['table'];
  const hands: Match['hands'] = [['r5', 'r10', 'r12', 'g2'], ['b1'], ['y4']];
  const cardFor = (tricks: number) =>
    timeUp(playing({ hands, table, predictions: [tricks, 0, 0] })).table[2].card;
  expect(cardFor(1)).toBe('r10');
  expect(cardFor(0)).toBe('r5');

  let match = startMatch(seatsFor(4));
  while (match.round < 6) {
    const next = timeUp(match);
    if (match.phase === 'play') {
      expect(match.hands[match.turn]).toContain(next.table.at(-1)!.card);
    }
    match = next;
  }
});

it("never shows another person's cards", () => {
  const match = playing({ turnedUp: 'b12' });
  const view = matchFor(match, 1, here, 0);
  expect(view.hand).toEqual(['r9', 'b1']);
  expect(view.players[0].name).toBe('P1');
  expect(view.turn).toBe(2);
  const text = JSON.stringify(view);
  for (const card of ['r5', 'g2', 'y4', '"W"']) expect(text).not.toContain(card);
});

it('plays short games with a last round without trump', () => {
  let match = startMatch(seatsFor(3), undefined, 5);
  while (match.phase !== 'over') {
    if (match.round === 5) expect(match).toMatchObject({ turnedUp: null });
    else expect(match.turnedUp).not.toBeNull();
    match = timeUp(match);
  }
  expect(match.scores).toHaveLength(5);
  expect(startMatch(seatsFor(6), undefined, null).rounds).toBe(10);
});

import { expect, it } from 'vitest';
import { fromCode, suitIndex, toCode } from '../game/cards';
import { adviseNow, dealUnseen, isSureWin } from './advisor';
import { newGame, replay, type Game } from './game';

const lastTwoCards: Game = {
  ...newGame,
  players: 3,
  round: 2,
  turnedUp: 'b7',
  hand: ['W', 'r1'],
  starter: 0,
  predictions: [1, 0, 0],
};

it('knows that an Oracle is a sure win', () => {
  const state = replay(lastTwoCards);
  expect(isSureWin(state, toCode('W'))).toBe(true);
  expect(isSureWin(state, toCode('r1'))).toBe(false);
});

it('plays a loser when no more tricks are needed', () => {
  const game: Game = {
    ...lastTwoCards,
    hand: ['r1', 'r13'],
    starter: 1,
    predictions: [0, 1, 0],
    played: ['r5', 'r8'],
  };
  expect(fromCode(adviseNow(replay(game), 200).pick)).toBe('r1');
});

it('never suggests the forbidden prediction', () => {
  const game: Game = { ...lastTwoCards, starter: 1, predictions: [null, 1, 0] };
  expect(adviseNow(replay(game), 200).pick).not.toBe(1);
});

it('does not deal a colour to someone who has run out of it', () => {
  const game: Game = {
    ...lastTwoCards,
    round: 4,
    hand: ['r1', 'r2', 'g1', 'g2'],
    starter: 1,
    played: ['r5', 'g8'],
  };
  for (let i = 0; i < 50; i++) {
    const hands = dealUnseen(replay(game));
    expect(hands[2].some((card) => suitIndex(card) === 0)).toBe(false);
  }
});

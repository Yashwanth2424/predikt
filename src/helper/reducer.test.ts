import { describe, expect, it } from 'vitest';
import type { Card } from '../game/cards';
import { forbiddenPrediction, newGame, replay, type Game } from './game';
import { reducer, type Action, type HelperState } from './reducer';

const start = (game: Partial<Game> = {}): HelperState => ({
  game: { ...newGame, ...game },
  past: [],
  note: '',
  tab: 'r',
  panel: null,
});

const run = (state: HelperState, ...actions: Action[]) => actions.reduce(reducer, state);
const add = (card: Card): Action => ({ type: 'toggleCard', card });
const play = (card: Card): Action => ({ type: 'play', card });
const say = (tricks: number): Action => ({ type: 'predict', tricks });

const roundOfTwo: Partial<Game> = {
  players: 3,
  round: 2,
  turnedUp: 'b7',
  hand: ['r9', 'g2'],
  starter: 1,
  step: 'predict',
};

describe('my hand', () => {
  it('has at most 4 Oracles, including the one that was turned up', () => {
    const state = start({ round: 8, turnedUp: 'W', dealersChoice: 'r', step: 'cards' });
    const next = run(state, add('W'), add('W'), add('W'), add('W'));
    expect(next.game.hand).toEqual(['W', 'W', 'W']);
    expect(next.note).toBe('All 4 Oracles are used.');
  });

  it('cannot be bigger than the round', () => {
    const next = run(
      start({ round: 1, turnedUp: 'J', step: 'cards' }),
      add('r1'),
      add('r2'),
    );
    expect(next.game.hand).toEqual(['r1']);
  });

  it('cannot contain the turned-up card', () => {
    const next = run(start({ round: 3, turnedUp: 'b7', step: 'cards' }), add('b7'));
    expect(next.game.hand).toEqual([]);
  });
});

describe('predictions', () => {
  it('may not add up to the number of tricks', () => {
    const state = run(start(roundOfTwo), say(1), say(0));
    expect(forbiddenPrediction(state.game, 0)).toBe(1);
    expect(run(state, say(1)).game.predictions[0]).toBeNull();
    expect(run(state, say(2)).game.step).toBe('play');
  });

  it('can be taken back one by one', () => {
    const state = run(start(roundOfTwo), say(1), say(0), { type: 'back' });
    expect(state.game.predictions).toEqual([null, 1, null]);
  });
});

describe('playing a round', () => {
  const ready = run(start(roundOfTwo), say(1), say(0), say(0));

  it('makes me follow the led colour', () => {
    const state = run(ready, play('r3'), play('r5'), play('g2'));
    expect(state.game.played).toHaveLength(2);
    expect(state.note).toBe('You must follow red.');
  });

  it('refuses a card that was already used', () => {
    expect(run(ready, play('r3'), play('r3')).game.played).toEqual(['r3']);
  });

  it('remembers who has run out of a colour', () => {
    const { voids } = replay(run(ready, play('r3'), play('g5')).game);
    expect([...voids[2]]).toEqual([0]);
  });

  it('writes the score when the round is over, and removes it on undo', () => {
    const cards: Card[] = ['r3', 'r5', 'r9', 'g2', 'g4', 'g6'];
    const done = run(ready, ...cards.map(play));
    expect(done.game.scores).toEqual([{ round: 2, said: [0, 1, 0], won: [1, 0, 1] }]);
    expect(run(done, { type: 'undo' }).game.scores).toEqual([]);
  });
});

describe('moving on', () => {
  it('passes the start to the next player in the next round', () => {
    const state = run(start({ ...roundOfTwo, step: 'result' }), { type: 'next' });
    expect(state.game).toMatchObject({ round: 3, starter: 2, hand: [], step: 'trump' });
  });

  it('asks before a new player count deletes the scores', () => {
    const scores = [{ round: 1, said: [0, 1, 1, 0], won: [0, 1, 0, 0] }];
    const state = run(start({ scores }), { type: 'setPlayers', players: 5 });
    expect(state.game.players).toBe(4);
    expect(run(state, { type: 'startNewGame' }).game).toMatchObject({
      players: 5,
      scores: [],
    });
  });

  it('does not accept two players with the same name', () => {
    const state = run(
      start(),
      { type: 'setName', player: 1, name: 'Mia' },
      { type: 'setName', player: 2, name: 'mia ' },
      { type: 'next' },
    );
    expect(state.game.step).toBe('players');
  });
});

import { describe, expect, it } from 'vitest';
import { SUITS, toCode, type Card, type Suit } from './cards';
import { legalCards, newTrick, NO_SUIT, playInto } from './trick';

function playTrick(cards: Card[], trump?: Suit) {
  const trick = newTrick();
  const trumpIndex = trump ? SUITS.indexOf(trump) : NO_SUIT;
  cards.forEach((card, player) => playInto(trick, player, toCode(card), trumpIndex));
  return trick;
}

const canPlay = (hand: Card[], onTable: Card[]) =>
  legalCards(hand.map(toCode), playTrick(onTable)).length;

describe('who wins a trick', () => {
  it('is won by the highest card of the led colour', () => {
    expect(playTrick(['g3', 'r4', 'g11', 'g9']).winner).toBe(2);
  });

  it('is won by trump over the led colour', () => {
    expect(playTrick(['b13', 'r1', 'b2'], 'r').winner).toBe(1);
  });

  it('is won by the first Wizard', () => {
    expect(playTrick(['b13', 'W', 'g1', 'W'], 'b').winner).toBe(1);
  });

  it('takes the colour of the first normal card after a Jester', () => {
    expect(playTrick(['J', 'y2', 'g9', 'y5']).winner).toBe(3);
  });

  it('is won by the first Jester if there are only Jesters', () => {
    expect(playTrick(['J', 'J', 'J']).winner).toBe(0);
  });
});

describe('which cards may be played', () => {
  it('forces following the led colour, but always allows Wizards and Jesters', () => {
    expect(canPlay(['b2', 'g1', 'J', 'W'], ['b13'])).toBe(3);
  });

  it('allows everything without a card of the led colour', () => {
    expect(canPlay(['g1', 'r5'], ['b13'])).toBe(2);
  });

  it('allows everything after a Wizard', () => {
    expect(canPlay(['b2', 'g1'], ['b13', 'W'])).toBe(2);
  });
});

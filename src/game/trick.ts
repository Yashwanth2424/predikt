import { MIST, ORACLE, rankOf, suitIndex } from './cards';

export interface Trick {
  led: number;
  best: number;
  winner: number;
  hasOracle: boolean;
  size: number;
}

export const NO_SUIT = -1;

export const newTrick = (): Trick => ({
  led: NO_SUIT,
  best: -1,
  winner: -1,
  hasOracle: false,
  size: 0,
});

export function power(card: number, trick: Trick, trump: number) {
  if (card === ORACLE) return 1000;
  if (card === MIST) return 0;
  const suit = suitIndex(card);
  const led = trick.led === NO_SUIT && !trick.hasOracle ? suit : trick.led;
  if (suit === trump) return 100 + rankOf(card);
  return suit === led ? 10 + rankOf(card) : -1;
}

export function playInto(trick: Trick, player: number, card: number, trump: number) {
  const value = power(card, trick, trump);
  const suit = suitIndex(card);
  if (suit !== NO_SUIT && trick.led === NO_SUIT && !trick.hasOracle) trick.led = suit;
  if (value > trick.best) {
    trick.best = value;
    trick.winner = player;
  }
  if (card === ORACLE) trick.hasOracle = true;
  trick.size++;
}

// House rule: once an Oracle is in the trick, every card is allowed.
export function legalCards(hand: number[], trick: Trick) {
  const { led, hasOracle } = trick;
  if (led === NO_SUIT || hasOracle || !hand.some((c) => suitIndex(c) === led))
    return hand;
  return hand.filter((c) => suitIndex(c) === NO_SUIT || suitIndex(c) === led);
}

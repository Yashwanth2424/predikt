import { JESTER, rankOf, suitIndex, WIZARD } from './cards';

export interface Trick {
  led: number;
  best: number;
  winner: number;
  hasWizard: boolean;
  size: number;
}

export const NO_SUIT = -1;

export const newTrick = (): Trick => ({
  led: NO_SUIT,
  best: -1,
  winner: -1,
  hasWizard: false,
  size: 0,
});

export function power(card: number, trick: Trick, trump: number) {
  if (card === WIZARD) return 1000;
  if (card === JESTER) return 0;
  const suit = suitIndex(card);
  const led = trick.led === NO_SUIT && !trick.hasWizard ? suit : trick.led;
  if (suit === trump) return 100 + rankOf(card);
  return suit === led ? 10 + rankOf(card) : -1;
}

export function playInto(trick: Trick, player: number, card: number, trump: number) {
  const value = power(card, trick, trump);
  const suit = suitIndex(card);
  if (suit !== NO_SUIT && trick.led === NO_SUIT && !trick.hasWizard) trick.led = suit;
  if (value > trick.best) {
    trick.best = value;
    trick.winner = player;
  }
  if (card === WIZARD) trick.hasWizard = true;
  trick.size++;
}

// House rule: once a Wizard is in the trick, every card is allowed.
export function legalCards(hand: number[], trick: Trick) {
  const { led, hasWizard } = trick;
  if (led === NO_SUIT || hasWizard || !hand.some((c) => suitIndex(c) === led))
    return hand;
  return hand.filter((c) => suitIndex(c) === NO_SUIT || suitIndex(c) === led);
}

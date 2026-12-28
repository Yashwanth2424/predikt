import { isSpecial, type Card, type Suit } from '../src/game/cards';

// These numbers gave the most exact predictions in thousands of practice games.
const PLAIN = 3.5;
const TRUMP = 0.9;
const WITHOUT_TRUMP = 2.2;
const CAUTION = 0.5;

function chance(card: Card, trump: Suit | null, others: number) {
  if (card === 'W') return 0.95;
  if (isSpecial(card)) return 0;
  const rank = Number(card.slice(1)) / 13;
  if (card[0] === trump) return (0.5 + rank / 2) ** (TRUMP * others);
  return rank ** ((trump ? PLAIN : WITHOUT_TRUMP) * others);
}

// How many tricks these cards will probably win.
export const expectedTricks = (hand: Card[], trump: Suit | null, players: number) =>
  hand.reduce((total, card) => total + chance(card, trump, players - 1), -CAUTION);

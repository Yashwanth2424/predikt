export type Suit = 'r' | 'y' | 'g' | 'b';
export type Special = 'W' | 'J';
export type Card = `${Suit}${number}` | Special;

export const SUITS: Suit[] = ['r', 'y', 'g', 'b'];
export const SUIT_NAMES: Record<Suit, string> = {
  r: 'Red',
  y: 'Yellow',
  g: 'Green',
  b: 'Blue',
};
export const RANKS = Array.from({ length: 13 }, (_, i) => i + 1);
// The five groups of cards to choose from: one per colour, and the special cards.
export type Tab = Suit | 'special';
const DECK_SIZE = 60;
export const roundsFor = (players: number) => DECK_SIZE / players;
export const COPIES_OF_SPECIAL = 4;

export const isSpecial = (card: Card): card is Special => card === 'W' || card === 'J';
export const colourOf = (card: Card) => card[0] as Suit | Special;
export const tabOf = (card: Card): Tab =>
  isSpecial(card) ? 'special' : (card[0] as Suit);
export const cardOf = (suit: Suit, rank: number): Card => `${suit}${rank}`;

export const faceOf = (card: Card) => (isSpecial(card) ? card : card.slice(1));

export function cardName(card: Card) {
  if (card === 'W') return 'Oracle';
  if (card === 'J') return 'Mist';
  return `${SUIT_NAMES[card[0] as Suit]} ${card.slice(1)}`;
}

export const withArticle = (card: Card) => {
  if (card === 'W') return 'an Oracle';
  return card === 'J' ? 'a Mist' : cardName(card);
};

const SORT_ORDER = 'WrygbJ';

export function sortCards(cards: Card[]) {
  return [...cards].sort(
    (a, b) =>
      SORT_ORDER.indexOf(a[0]) - SORT_ORDER.indexOf(b[0]) ||
      Number(b.slice(1)) - Number(a.slice(1)),
  );
}

// The simulation plays thousands of rounds, so it uses numbers instead of strings:
// 0-51 are suit * 13 + (rank - 1), then Oracle and Mist.
export const ORACLE = 52;
export const MIST = 53;

export const suitIndex = (code: number) => (code > 51 ? -1 : Math.floor(code / 13));
export const rankOf = (code: number) => (code % 13) + 1;

export function toCode(card: Card) {
  if (card === 'W') return ORACLE;
  if (card === 'J') return MIST;
  return SUITS.indexOf(card[0] as Suit) * 13 + Number(card.slice(1)) - 1;
}

export function fromCode(code: number): Card {
  if (code === ORACLE) return 'W';
  if (code === MIST) return 'J';
  return cardOf(SUITS[suitIndex(code)], rankOf(code));
}

export function fullDeck() {
  const deck = Array.from({ length: 52 }, (_, i) => i);
  for (let i = 0; i < COPIES_OF_SPECIAL; i++) deck.push(ORACLE, MIST);
  return deck;
}

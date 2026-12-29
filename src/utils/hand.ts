import type { Card } from '../game/cards';

// Oracles and Mists can be in a hand more than once, so every card gets its own id.
export function withIds(cards: Card[]) {
  const seen = new Map<Card, number>();
  return cards.map((card) => {
    const copy = (seen.get(card) ?? 0) + 1;
    seen.set(card, copy);
    return { id: `hand-${card}-${copy}`, card };
  });
}

import { useEffect, useState } from 'react';
import type { Card } from '../game/cards';
import type { MatchView } from '../game/protocol';

// With this many cards the next one is close, so the first tap only lifts a card.
const EASY_TO_MISS = 6;

interface Lifted {
  id: string;
  card: Card;
  move: string;
}

export function useLiftedCard(match: MatchView, onPlay: (card: Card) => void) {
  const { phase, turn, hand, playable, round } = match;
  const [chosen, setChosen] = useState<Lifted | null>(null);
  const canPlay = phase === 'play' && turn === 0;
  const move = `${round}-${hand.length}`;
  const lifted = canPlay && chosen?.move === move ? chosen : null;
  const isLifted = lifted !== null;

  useEffect(() => {
    if (!isLifted) return;
    const putDown = (event: PointerEvent) => {
      if (!(event.target as Element).closest('.fan-card')) setChosen(null);
    };
    document.addEventListener('pointerdown', putDown);
    return () => document.removeEventListener('pointerdown', putDown);
  }, [isLifted]);

  const tap = (card: Card, id: string) => {
    if (!playable.includes(card)) return;
    if (hand.length < EASY_TO_MISS || lifted?.id === id) onPlay(card);
    else setChosen({ id, card, move });
  };

  return { lifted, tap: canPlay ? tap : null };
}

import { useEffect, useState } from 'react';
import type { Card } from '../game/cards';
import type { MatchView } from '../game/protocol';
import { useKeys } from '../hooks/useKeys';
import { withIds } from '../utils/hand';

// With this many cards the next one is close, so the first tap only lifts a card.
const EASY_TO_MISS = 6;

interface Lifted {
  id: string;
  card: Card;
  move: string;
  byKey?: boolean;
}

export function useLiftedCard(
  match: MatchView,
  isOpen: boolean,
  onPlay: (card: Card) => void,
) {
  const { phase, turn, hand, playable, round } = match;
  const [chosen, setChosen] = useState<Lifted | null>(null);
  const canPlay = isOpen && phase === 'play' && turn === 0;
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

  // The arrows go through the cards that may be played, and Enter plays one.
  useKeys((key) => {
    if (!canPlay) return false;
    if (lifted && key === 'Enter') {
      onPlay(lifted.card);
      return true;
    }
    if (lifted && key === 'Escape') {
      setChosen(null);
      return true;
    }
    if (key !== 'ArrowLeft' && key !== 'ArrowRight') return false;
    const choices = withIds(hand).filter(({ card }) => playable.includes(card));
    const step = key === 'ArrowRight' ? 1 : -1;
    const from = choices.findIndex(({ id }) => id === lifted?.id);
    const start = from < 0 && step < 0 ? choices.length : from;
    const next = choices.at((start + step) % choices.length);
    if (next) setChosen({ ...next, move, byKey: true });
    return true;
  });

  return { lifted, tap: canPlay ? tap : null };
}

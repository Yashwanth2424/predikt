import { useEffect, useState } from 'react';
import { collectTrick } from '../utils/cardMotion';
import type { RoundState } from './game';

export const SHOW_FOR = 2200;

// Keeps a finished trick on the table for a moment, then the winner collects it.
export function useLastTrick({ table, lastTrick, lastWinner, tricksDone }: RoundState) {
  const [clearedTricks, setClearedTricks] = useState(tricksDone);
  const isNew = tricksDone > clearedTricks;
  const isShown = isNew && table.length === 0;

  useEffect(() => {
    const clear = () => {
      if (isShown) collectTrick();
      setClearedTricks(tricksDone);
    };
    const timer = window.setTimeout(clear, isShown ? SHOW_FOR : 0);
    return () => window.clearTimeout(timer);
  }, [tricksDone, isShown]);

  return isShown ? { cards: lastTrick, winner: lastWinner?.player } : null;
}

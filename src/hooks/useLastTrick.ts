import { useEffect, useState } from 'react';
import type { RoundState, TableCard } from '../game/game';

const SHOW_FOR = 2200;

// Keeps a finished trick on the table for a moment, so everyone can see the last card.
export function useLastTrick({
  table,
  lastTrick,
  tricksDone,
}: RoundState): TableCard[] | null {
  const [clearedTricks, setClearedTricks] = useState(tricksDone);

  useEffect(() => {
    const isNew = tricksDone > clearedTricks;
    const timer = window.setTimeout(
      () => setClearedTricks(tricksDone),
      isNew ? SHOW_FOR : 0,
    );
    return () => window.clearTimeout(timer);
  }, [tricksDone, clearedTricks]);

  return tricksDone > clearedTricks && table.length === 0 ? lastTrick : null;
}

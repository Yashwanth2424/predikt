import { useEffect, useState } from 'react';
import type { MatchView } from '../game/protocol';
import { dealTime } from '../utils/dealing';
import { isBidding } from './texts';

// First the cards are dealt, then the trump card is shown, then the predictions start.
export function useDeal(match: MatchView, hasJustStarted: boolean) {
  const { round, trump } = match;
  const players = match.players.length;
  const [dealtRound, setDealtRound] = useState(() => (hasJustStarted ? 0 : round));
  const [seen, setSeen] = useState({ round, trump });
  const [showsTrump, setShowsTrump] = useState(false);
  const isDealing = isBidding(match) && dealtRound !== round;

  if (seen.round !== round || seen.trump !== trump) {
    setSeen({ round, trump });
    if (seen.round === round && trump && !isDealing) setShowsTrump(true);
  }

  useEffect(() => {
    if (!isDealing) return;
    const timer = window.setTimeout(() => setShowsTrump(true), dealTime(round, players));
    return () => window.clearTimeout(timer);
  }, [isDealing, round, players]);

  return {
    isDealing,
    showsTrump,
    showTrump: () => setShowsTrump(true),
    hideTrump: () => {
      setShowsTrump(false);
      setDealtRound(round);
    },
  };
}

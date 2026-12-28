import { useEffect, useState } from 'react';
import { dealTime } from '../../hooks/cardMotion';
import type { MatchView } from '../protocol';
import { isBidding } from './texts';

// The server adds time for dealing, so a longer turn means that the round has just started.
const hasJustStarted = (match: MatchView) =>
  isBidding(match) && (match.timeLeft ?? 0) > match.turnTime;

// First the cards are dealt, then the trump card is shown, then the predictions start.
export function useDeal(match: MatchView) {
  const { round, trump } = match;
  const [dealtRound, setDealtRound] = useState(() => (hasJustStarted(match) ? 0 : round));
  const [seen, setSeen] = useState({ round, trump });
  const [showsTrump, setShowsTrump] = useState(false);
  const isDealing = isBidding(match) && dealtRound !== round;

  if (seen.round !== round || seen.trump !== trump) {
    setSeen({ round, trump });
    if (seen.round === round && trump && !isDealing) setShowsTrump(true);
  }

  useEffect(() => {
    if (!isDealing) return;
    const timer = window.setTimeout(() => setShowsTrump(true), dealTime(round));
    return () => window.clearTimeout(timer);
  }, [isDealing, round]);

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

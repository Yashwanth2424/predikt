import { useEffect, useRef } from 'react';
import type { MatchView } from '../game/protocol';
import { points } from '../game/scores';
import { play } from '../sounds/sounds';
import { dealGap, SHUFFLE_TIME } from '../utils/cardMotion';

const LANDING = 560;
const WINNER_SHOWS = 850;

interface State {
  isDealing: boolean;
  showsTrump: boolean;
  isMyTurn: boolean;
  showsResult: boolean;
}

export function useMatchSounds(
  match: MatchView,
  { isDealing, showsTrump, isMyTurn, showsResult }: State,
) {
  const { phase, round, table, winner, predictions, scores } = match;
  const played = table.length;
  const predicted = predictions.filter((p) => p !== null).length;
  const before = useRef({ played, predicted });
  const last = scores.at(-1);
  const isRight = last ? points(last.said[0], last.won[0]) > 0 : false;
  const isOver = phase === 'over';

  useEffect(() => {
    const old = before.current;
    before.current = { played, predicted };
    if (played > old.played) {
      const timer = window.setTimeout(() => play('card'), LANDING);
      return () => window.clearTimeout(timer);
    }
    if (predicted > old.predicted) play('predicted');
  }, [played, predicted]);

  useEffect(() => {
    if (winner === null) return;
    const sound = winner === 0 ? 'myTrick' : 'trick';
    const timer = window.setTimeout(() => play(sound), WINNER_SHOWS);
    return () => window.clearTimeout(timer);
  }, [winner]);

  useEffect(() => {
    if (!isDealing) return;
    play('shuffle');
    const timers = Array.from({ length: round }, (_, i) =>
      window.setTimeout(() => play('deal'), SHUFFLE_TIME + 100 + i * dealGap(round)),
    );
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [isDealing, round]);

  useEffect(() => {
    if (showsTrump) play('reveal');
  }, [showsTrump]);

  useEffect(() => {
    if (isMyTurn) play('turn');
  }, [isMyTurn]);

  useEffect(() => {
    if (isOver) play('finale');
    else if (showsResult) play(isRight ? 'perfect' : 'missed');
  }, [isOver, showsResult, isRight]);
}

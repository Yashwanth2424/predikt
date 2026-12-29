import { useEffect, useRef } from 'react';
import type { MatchView } from '../game/protocol';
import { points } from '../game/scores';
import { play } from '../sounds/sounds';
import { dealGap, SHUFFLE_TIME } from '../utils/dealing';

const LANDING = 420;
const MY_LANDING = 250;
const MOST_DEAL_SOUNDS = 20;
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
  const isMine = table.at(-1)?.player === 0;
  const dealt = round * match.players.length;
  const predicted = predictions.filter((p) => p !== null).length;
  const before = useRef({ played, predicted });
  const last = scores.at(-1);
  const isRight = last ? points(last.said[0], last.won[0]) > 0 : false;
  const isOver = phase === 'over';

  useEffect(() => {
    const old = before.current;
    before.current = { played, predicted };
    if (played > old.played) {
      const timer = window.setTimeout(() => play('card'), isMine ? MY_LANDING : LANDING);
      return () => window.clearTimeout(timer);
    }
    if (predicted > old.predicted) play('predicted');
  }, [played, predicted, isMine]);

  useEffect(() => {
    if (winner === null) return;
    const sound = winner === 0 ? 'myTrick' : 'trick';
    const timer = window.setTimeout(() => play(sound), WINNER_SHOWS);
    return () => window.clearTimeout(timer);
  }, [winner]);

  useEffect(() => {
    if (!isDealing) return;
    play('shuffle');
    const step = Math.ceil(dealt / MOST_DEAL_SOUNDS);
    const timers = Array.from({ length: Math.ceil(dealt / step) }, (_, i) =>
      window.setTimeout(() => play('deal'), SHUFFLE_TIME + i * step * dealGap(dealt)),
    );
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [isDealing, dealt]);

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

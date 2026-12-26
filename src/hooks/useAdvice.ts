import { useEffect, useMemo, useState } from 'react';
import type { Advice } from '../game/advisor';
import { replay, type Game } from '../game/game';
import { requestAdvice } from './adviceWorker';

export function useAdvice(game: Game, enabled: boolean) {
  const { players, round, hand, turnedUp, dealersChoice, starter, predictions, played } =
    game;
  const situationKey = useMemo(
    () =>
      JSON.stringify([
        players,
        round,
        hand,
        turnedUp,
        dealersChoice,
        starter,
        predictions,
        played,
      ]),
    [players, round, hand, turnedUp, dealersChoice, starter, predictions, played],
  );
  const [result, setResult] = useState<{ key: string; advice: Advice } | null>(null);

  useEffect(() => {
    if (!enabled) return;
    return requestAdvice(replay(game), (advice) =>
      setResult({ key: situationKey, advice }),
    );
    // The key covers every part of the game that changes the advice.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [situationKey, enabled]);

  return enabled && result?.key === situationKey ? result.advice : null;
}

import { useCallback, useEffect, useState } from 'react';
import type { Step } from '../game/game';
import { COLLECT_TIME } from './cardMotion';
import { SHOW_FOR } from './useLastTrick';

// Keeps the table open after the last card, so the last trick can be seen too.
export function useRoundEnding(step: Step) {
  const [lastStep, setLastStep] = useState(step);
  const isEnding = lastStep === 'play' && step === 'result';

  useEffect(() => {
    const wait = isEnding ? SHOW_FOR + COLLECT_TIME : 0;
    const timer = window.setTimeout(() => setLastStep(step), wait);
    return () => window.clearTimeout(timer);
  }, [step, isEnding]);

  const showResult = useCallback(() => setLastStep('result'), []);
  return { isEnding, showResult };
}

import { useCallback, useEffect, useState } from 'react';
import { COLLECT_TIME } from '../utils/cardMotion';
import type { Step } from './game';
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

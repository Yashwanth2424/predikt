import { adviseInBackground, type Advice, type Situation } from '../game/advisor';
import type { AdviceReply, AdviceRequest } from '../game/advisor.worker';

let worker: Worker | null = null;
let lastId = 0;
let waiting: { id: number; retry: () => void; onDone: (advice: Advice) => void } | null =
  null;

try {
  worker = new Worker(new URL('../game/advisor.worker.ts', import.meta.url), {
    type: 'module',
  });
  worker.onmessage = ({ data }: MessageEvent<AdviceReply>) => {
    if (waiting?.id !== data.id) return;
    const { onDone } = waiting;
    waiting = null;
    onDone(data.advice);
  };
  worker.onerror = () => {
    worker = null;
    waiting?.retry();
  };
} catch {
  worker = null;
}

// Uses a separate thread so card movement never waits for the calculation.
// Falls back to the page itself if the browser can't start one.
export function requestAdvice(situation: Situation, onDone: (advice: Advice) => void) {
  let stopFallback: (() => void) | undefined;
  const id = ++lastId;
  const retry = () => {
    waiting = null;
    stopFallback = adviseInBackground(situation, onDone);
  };

  if (worker) {
    waiting = { id, retry, onDone };
    worker.postMessage({ id, situation } satisfies AdviceRequest);
  } else {
    retry();
  }

  return () => {
    stopFallback?.();
    if (waiting?.id !== id) return;
    waiting = null;
    worker?.postMessage({ id, situation: null } satisfies AdviceRequest);
  };
}

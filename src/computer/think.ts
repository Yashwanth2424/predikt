import type { Match, Presence } from '../game/match';
import type { Move } from '../game/protocol';
import { moveOf, type Level } from './levels';
import type { Question } from './levels.worker';

// A hard player thinks in a separate thread, so the cards keep moving smoothly.
function askWorker(question: Question) {
  return new Promise<Move | null>((resolve, reject) => {
    const worker = new Worker(new URL('./levels.worker.ts', import.meta.url), {
      type: 'module',
    });
    worker.onmessage = ({ data }: MessageEvent<Move | null>) => {
      worker.terminate();
      resolve(data);
    };
    worker.onerror = () => {
      worker.terminate();
      reject(new Error('The worker stopped'));
    };
    worker.postMessage(question);
  });
}

export async function think(match: Match, level: Level, presence: Presence) {
  const isHard =
    level === 'hard' && (match.phase === 'predict' || match.phase === 'play');
  if (!isHard) return moveOf(match, level, presence);
  try {
    return await askWorker({ match, level, presence });
  } catch {
    return moveOf(match, level, presence);
  }
}

import { flushSync } from 'react-dom';
import type { Look } from '../game/game';

const BACKGROUND: Record<Look, string> = { blue: '#1b1144', white: '#ffffff' };

export function applyLook(look: Look) {
  document.documentElement.dataset.look = look;
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', BACKGROUND[look]);
}

export function switchLookSmoothly(change: () => void) {
  const canFade =
    'startViewTransition' in document &&
    !matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!canFade) {
    change();
    return;
  }
  // A quick second tap skips the running fade, which is fine.
  document.startViewTransition(() => flushSync(change)).ready.catch(() => {});
}

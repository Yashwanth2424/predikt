import { flushSync } from 'react-dom';

// Makes a change with a soft fade from the old page to the new one.
export function fade(change: () => void) {
  const canFade =
    'startViewTransition' in document &&
    !matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (canFade) {
    document.startViewTransition(() => flushSync(change)).ready.catch(() => {});
  } else {
    change();
  }
}

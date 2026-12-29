import { useSyncExternalStore } from 'react';

function mediaHook(condition: string) {
  const query = matchMedia(condition);
  const subscribe = (listener: () => void) => {
    query.addEventListener('change', listener);
    return () => query.removeEventListener('change', listener);
  };
  return () => useSyncExternalStore(subscribe, () => query.matches);
}

export const useTallScreen = mediaHook('(min-height: 780px)');
// Enough space to show the scores beside the table.
export const useBigScreen = mediaHook('(min-width: 1000px) and (min-height: 600px)');

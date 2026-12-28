import { useSyncExternalStore } from 'react';

const query = matchMedia('(min-height: 780px)');

function subscribe(listener: () => void) {
  query.addEventListener('change', listener);
  return () => query.removeEventListener('change', listener);
}

export const useTallScreen = () => useSyncExternalStore(subscribe, () => query.matches);

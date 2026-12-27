import { useEffect } from 'react';

// Loads a new version right away where nothing can get lost.
export function useAppUpdates(isSafe: boolean) {
  useEffect(() => {
    const worker = navigator.serviceWorker;
    if (!isSafe || !worker?.controller) return;
    const reload = () => window.location.reload();
    worker.addEventListener('controllerchange', reload, { once: true });
    return () => worker.removeEventListener('controllerchange', reload);
  }, [isSafe]);
}

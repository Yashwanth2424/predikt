import { useEffect } from 'react';

const IDLE_LIMIT = 10 * 60 * 1000;

// Lets the screen sleep again after ten minutes without a tap, to save battery.
export function useScreenAwake(enabled: boolean) {
  useEffect(() => {
    if (!enabled || !('wakeLock' in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let asking = false;
    let stopped = false;
    let idleTimer = 0;

    const release = () => {
      void lock?.release();
      lock = null;
    };

    const keepAwake = async () => {
      if (document.visibilityState !== 'visible') return;
      window.clearTimeout(idleTimer);
      idleTimer = window.setTimeout(release, IDLE_LIMIT);
      if (asking || (lock && !lock.released)) return;
      asking = true;
      try {
        lock = await navigator.wakeLock.request('screen');
        if (stopped) release();
      } catch {
        // Low battery or not allowed: the screen just behaves as usual.
      }
      asking = false;
    };

    void keepAwake();
    document.addEventListener('visibilitychange', keepAwake);
    document.addEventListener('pointerup', keepAwake);
    return () => {
      stopped = true;
      window.clearTimeout(idleTimer);
      release();
      document.removeEventListener('visibilitychange', keepAwake);
      document.removeEventListener('pointerup', keepAwake);
    };
  }, [enabled]);
}

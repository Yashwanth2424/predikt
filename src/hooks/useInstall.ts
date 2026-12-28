import { useSyncExternalStore } from 'react';

interface InstallEvent extends Event {
  prompt: () => Promise<void>;
}

let offer: InstallEvent | null = null;
const listeners = new Set<() => void>();
const setOffer = (event: InstallEvent | null) => {
  offer = event;
  listeners.forEach((listener) => listener());
};

// Android offers this early, so listen before the first page appears.
window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  setOffer(event as InstallEvent);
});
window.addEventListener('appinstalled', () => setOffer(null));

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

const isFullScreen = () =>
  matchMedia('(display-mode: standalone)').matches ||
  (navigator as { standalone?: boolean }).standalone === true;

export function useInstall() {
  const current = useSyncExternalStore(subscribe, () => offer);
  const isPhone = matchMedia('(pointer: coarse)').matches;
  return {
    canInstall: isPhone && !isFullScreen(),
    install: current ? () => void current.prompt().then(() => setOffer(null)) : null,
  };
}

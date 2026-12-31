import { useSyncExternalStore } from 'react';

function loadSwitch(key: string) {
  try {
    return localStorage.getItem(key) !== 'off';
  } catch {
    return true;
  }
}

function createSwitch(key: string) {
  const listeners = new Set<() => void>();
  let isOn = loadSwitch(key);

  const get = () => isOn;
  const set = (value: boolean) => {
    isOn = value;
    try {
      localStorage.setItem(key, value ? 'on' : 'off');
    } catch {
      // The choice then only lasts until the page is closed.
    }
    listeners.forEach((listener) => listener());
  };
  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  };
  return { get, set, use: () => useSyncExternalStore(subscribe, get) };
}

export const soundSwitch = createSwitch('predikt-sound');
export const chatSwitch = createSwitch('predikt-chat');
export const openCardsSwitch = createSwitch('predikt-open-cards');

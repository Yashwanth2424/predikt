import { useSyncExternalStore } from 'react';

// A choice between on and off that this device remembers.
export function createSwitch(key: string) {
  const listeners = new Set<() => void>();
  let isOn = true;
  try {
    isOn = localStorage.getItem(key) !== 'off';
  } catch {
    // Without storage it starts switched on.
  }

  const get = () => isOn;
  const set = (value: boolean) => {
    isOn = value;
    try {
      localStorage.setItem(key, value ? 'on' : 'off');
    } catch {
      // Without storage the choice only lasts until the page closes.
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

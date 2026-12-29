import type { Look } from '../game/protocol';
import { createStore } from '../utils/storage';

interface Saved {
  name: string;
  seat: { code: string; key: string } | null;
  look: Look | null;
}

const store = createStore<Saved>('trick-helper-online', {
  name: '',
  seat: null,
  look: null,
});

export const loadOnline = store.get;

export const takeSeat = (code: string, name: string) =>
  store.set({ name, seat: { code, key: crypto.randomUUID() } });

export const leaveSeat = () => store.set({ seat: null });

export const saveLook = (look: Look) => store.set({ look });

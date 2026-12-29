import { createStore } from '../utils/storage';

interface Saved {
  seat: { code: string; key: string } | null;
}

const store = createStore<Saved>('trick-helper-online', {
  seat: null,
});

export const loadOnline = store.get;

export function takeSeat(code: string) {
  store.set({ seat: { code, key: crypto.randomUUID() } });
}

export const saveSeat = (seat: { code: string; key: string }) => store.set({ seat });

export const leaveSeat = () => store.set({ seat: null });

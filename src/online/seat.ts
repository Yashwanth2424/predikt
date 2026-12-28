import type { Look } from './protocol';

const KEY = 'trick-helper-online';

interface Saved {
  name: string;
  seat: { code: string; key: string } | null;
  look: Look | null;
}

const nothing: Saved = { name: '', seat: null, look: null };

// Kept in memory too, for browsers that don't allow saving.
let saved: Saved | null = null;

export function loadOnline(): Saved {
  if (saved) return saved;
  try {
    saved = { ...nothing, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') } as Saved;
  } catch {
    saved = nothing;
  }
  return saved;
}

function save(change: Partial<Saved>) {
  saved = { ...loadOnline(), ...change };
  try {
    localStorage.setItem(KEY, JSON.stringify(saved));
  } catch {
    // The seat is still remembered until the page is closed.
  }
}

export function takeSeat(code: string, name: string) {
  save({ name, seat: { code, key: crypto.randomUUID() } });
}

export const leaveSeat = () => save({ seat: null });

export const saveLook = (look: Look) => save({ look });

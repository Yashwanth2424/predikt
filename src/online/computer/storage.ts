import type { Room } from '../../../server/room';

const KEY = 'predikt-computer';

interface Saved {
  computers: number;
  length: number | null;
  room: Room | null;
  lesson: { room: Room; seen: string[] } | null;
  hasLearned: boolean;
}

const nothing: Saved = {
  computers: 3,
  length: 5,
  room: null,
  lesson: null,
  hasLearned: false,
};

// Kept in memory too, for browsers that don't allow saving.
let saved: Saved | null = null;

export function loadComputerGame(): Saved {
  if (saved) return saved;
  try {
    saved = { ...nothing, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') } as Saved;
  } catch {
    saved = nothing;
  }
  return saved;
}

export function saveComputerGame(change: Partial<Saved>) {
  saved = { ...loadComputerGame(), ...change };
  try {
    localStorage.setItem(KEY, JSON.stringify(saved));
  } catch {
    // The game still works, it just forgets when the page is closed.
  }
}

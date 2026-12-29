import type { Room } from '../game/room';
import { createStore } from '../utils/storage';

interface Saved {
  computers: number;
  length: number | null;
  room: Room | null;
  lesson: { room: Room; seen: string[] } | null;
  hasLearned: boolean;
}

const store = createStore<Saved>('predikt-computer', {
  computers: 3,
  length: 5,
  room: null,
  lesson: null,
  hasLearned: false,
});

export const loadComputerGame = store.get;
export const saveComputerGame = store.set;

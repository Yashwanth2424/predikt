import { LENGTHS } from '../game/protocol';
import type { Room } from '../game/room';
import { createStore } from '../utils/storage';
import { LEVELS, type Level } from './levels';
import { isSavedRoom } from './savedRoom';

interface Saved {
  computers: number;
  length: number | null;
  level: Level;
  room: Room | null;
  lesson: { room: Room; seen: string[] } | null;
  hasLearned: boolean;
}

const EMPTY: Saved = {
  computers: 3,
  length: 5,
  level: 'normal',
  room: null,
  lesson: null,
  hasLearned: false,
};

const repair = ({
  computers,
  length,
  level,
  room,
  lesson,
  hasLearned,
}: Saved): Saved => ({
  computers: [2, 3, 4, 5].includes(computers) ? computers : EMPTY.computers,
  length: length === null || LENGTHS.includes(length) ? length : EMPTY.length,
  level: LEVELS.includes(level) ? level : EMPTY.level,
  room: isSavedRoom(room) ? room : null,
  lesson: isSavedRoom(lesson?.room) && Array.isArray(lesson?.seen) ? lesson : null,
  hasLearned,
});

const store = createStore('predikt-computer', EMPTY, repair);

export const loadComputerGame = store.get;
export const saveComputerGame = store.set;

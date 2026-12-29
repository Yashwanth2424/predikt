import type { Look } from '../game/protocol';
import { createStore, load } from '../utils/storage';

export interface Profile {
  name: string;
  look: Look;
}

// Before there were profiles, the name and the picture were saved with the online seat.
const old = load<{ name?: string; look?: Look | null }>('trick-helper-online', {});

const store = createStore<Profile>('predikt-profile', {
  name: old.name ?? '',
  look: old.look ?? { picture: 0, colour: 0 },
});

export const loadProfile = store.get;
export const saveProfile = store.set;

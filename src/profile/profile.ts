import type { Look } from '../game/protocol';
import { readLook } from '../game/room';
import { createStore, load } from '../utils/storage';

export interface Profile {
  name: string;
  look: Look;
}

// Before there were profiles, the name and the picture were saved with the online seat.
const old = load<{ name?: string; look?: Look | null }>('trick-helper-online', {});

const repair = ({ name, look }: Profile): Profile => ({
  name: typeof name === 'string' ? name : '',
  look: readLook(look) ?? { picture: 0, colour: 0 },
});

const store = createStore(
  'predikt-profile',
  repair({ name: old.name ?? '', look: old.look ?? { picture: 0, colour: 0 } }),
  repair,
);

export const loadProfile = store.get;
export const saveProfile = store.set;

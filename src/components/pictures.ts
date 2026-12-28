import { createContext } from 'react';

// The picture of every player, in the same order as the names. Empty shows the first letter.
export const Pictures = createContext<string[]>([]);

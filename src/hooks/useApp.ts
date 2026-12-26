import { createContext, useContext, type Dispatch } from 'react';
import type { Action, AppState } from '../game/reducer';

export interface App extends AppState {
  dispatch: Dispatch<Action>;
}

export const AppContext = createContext<App | null>(null);

export function useApp() {
  const app = useContext(AppContext);
  if (!app) throw new Error('useApp must be used inside AppContext');
  return app;
}

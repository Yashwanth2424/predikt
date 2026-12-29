import { createContext, useContext, type Dispatch } from 'react';
import type { Action, HelperState } from './reducer';

interface HelperApp extends HelperState {
  dispatch: Dispatch<Action>;
}

export const HelperContext = createContext<HelperApp | null>(null);

export function useHelper() {
  const helper = useContext(HelperContext);
  if (!helper) throw new Error('useHelper must be used inside HelperContext');
  return helper;
}

import type { ReactNode } from 'react';
import { switchLookSmoothly } from '../hooks/switchLook';
import { useApp } from '../hooks/useApp';
import { LookIcon } from './Icons';

interface Props {
  start?: ReactNode;
  children?: ReactNode;
}

export function TopBar({ start, children }: Props) {
  const { game, dispatch } = useApp();
  return (
    <header>
      {start ?? <nav />}
      <button
        type="button"
        className="small-button look-button"
        aria-label={`Change the look to ${game.look === 'blue' ? 'light' : 'dark'}`}
        onClick={() => switchLookSmoothly(() => dispatch({ type: 'switchLook' }))}
      >
        <LookIcon />
      </button>
      {children}
    </header>
  );
}

import type { ReactNode } from 'react';
import { useTheme } from '../hooks/useTheme';
import { LookIcon } from './Icons';
import { TopLogo } from './Logo';

interface Props {
  start?: ReactNode;
  children?: ReactNode;
}

export function TopBar({ start, children }: Props) {
  const { theme, switchTheme } = useTheme();
  return (
    <header>
      {start ?? <TopLogo />}
      <button
        type="button"
        className="small-button look-button"
        aria-label={`Change the look to ${theme === 'dark' ? 'light' : 'dark'}`}
        onClick={switchTheme}
      >
        <LookIcon />
      </button>
      {children}
    </header>
  );
}

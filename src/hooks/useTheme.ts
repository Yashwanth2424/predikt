import { useState } from 'react';
import { flushSync } from 'react-dom';

type Theme = 'dark' | 'light';

const BACKGROUND: Record<Theme, string> = { dark: '#1b1144', light: '#ffffff' };

function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', BACKGROUND[theme]);
}

// index.html sets the saved theme before the first paint, so the page never flashes.
const currentTheme = () => document.documentElement.dataset.theme as Theme;
applyTheme(currentTheme());

export function useTheme() {
  const [theme, setTheme] = useState(currentTheme);

  const switchTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    const change = () => {
      applyTheme(next);
      setTheme(next);
    };
    try {
      localStorage.setItem('predikt-theme', next);
    } catch {
      // The choice then only lasts until the page is closed.
    }
    const canFade =
      'startViewTransition' in document &&
      !matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (canFade) {
      document.startViewTransition(() => flushSync(change)).ready.catch(() => {});
    } else {
      change();
    }
  };

  return { theme, switchTheme };
}

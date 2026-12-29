import { useEffect, useEffectEvent } from 'react';

// Listens to the keyboard, but not while someone types or a window is open.
// The function returns true when it used the key.
export function useKeys(onKey: (key: string) => boolean) {
  const handle = useEffectEvent((event: KeyboardEvent) => {
    const { key, target } = event;
    if (event.repeat && key === 'Enter') return;
    if (event.ctrlKey || event.metaKey || event.altKey || event.defaultPrevented) return;
    if (document.querySelector('dialog[open]')) return;
    if (target instanceof Element && target.closest('input, textarea')) return;
    // Enter already presses a button that has the focus.
    if (key === 'Enter' && target instanceof Element && target.closest('button')) return;
    if (!onKey(key)) return;
    event.preventDefault();
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  });

  useEffect(() => {
    const listener = (event: KeyboardEvent) => handle(event);
    document.addEventListener('keydown', listener);
    return () => document.removeEventListener('keydown', listener);
  }, []);
}

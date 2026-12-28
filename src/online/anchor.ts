import { useLayoutEffect, useRef, useState } from 'react';

const GAP = 8;
const TOP_BAR = 60;

// Puts a small box next to a player's circle. Without a circle, CSS decides the place.
export function useSeatAnchor(player: number, place: 'middle' | 'beside') {
  const box = useRef<HTMLDivElement>(null);
  const [hasSeat, setHasSeat] = useState(true);

  useLayoutEffect(() => {
    const element = box.current;
    const seat = document.querySelector(`[data-seat="${player}"]`);
    if (!element) return;
    if (!seat) {
      setHasSeat(false);
      return;
    }
    const target = seat.getBoundingClientRect();
    const half = element.offsetWidth / 2 + GAP;
    const x = target.x + target.width / 2;
    const left = Math.min(innerWidth - half, Math.max(half, x));
    const shift = Math.max(20 - half, Math.min(half - 20 - GAP, x - left));
    element.style.left = `${left}px`;
    element.style.setProperty('--shift', `${shift}px`);
    if (place === 'middle') {
      element.style.top = `${target.y + Math.min(target.height, 48) / 2}px`;
      return;
    }
    const above = target.y - GAP - element.offsetHeight;
    const isBelow = above < TOP_BAR;
    element.classList.toggle('below', isBelow);
    element.style.top = `${isBelow ? target.bottom + GAP : above}px`;
  }, [player, place]);

  return { box, hasSeat };
}

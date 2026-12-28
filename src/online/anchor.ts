import { useLayoutEffect, useRef, useState } from 'react';

const GAP = 8;
const TAG = 7;
const TOP_EDGE = 6;

type Place = 'beside' | 'over' | 'after' | 'none';

// Puts a bubble next to the circle of a player. The page can ask for another place with
// data-bubble. Where a player has no circle, CSS shows the bubble at the bottom.
export function useBubblePlace(selector: string, isText = false) {
  const box = useRef<HTMLDivElement>(null);
  const [place, setPlace] = useState<Place>('beside');

  useLayoutEffect(() => {
    const element = box.current;
    const seat = document.querySelector<HTMLElement>(selector);
    if (!element) return;
    if (!seat) {
      setPlace('none');
      return;
    }
    const wanted = isText ? 'beside' : ((seat.dataset.bubble ?? 'beside') as Place);
    setPlace(wanted);
    const target = seat.getBoundingClientRect();
    if (wanted === 'over' || wanted === 'after') {
      const x = wanted === 'over' ? target.x + target.width / 2 : target.right + 26;
      element.style.left = `${x}px`;
      element.style.top = `${target.y + target.height / 2}px`;
      return;
    }
    const half = element.offsetWidth / 2 + GAP;
    const x = target.x + target.width / 2;
    const left = Math.min(innerWidth - half, Math.max(half, x));
    const shift = Math.max(20 - half, Math.min(half - 20 - GAP, x - left));
    const above = target.y - GAP - TAG - element.offsetHeight;
    const isBelow = above < TOP_EDGE;
    element.style.left = `${left}px`;
    element.style.setProperty('--shift', `${shift}px`);
    element.classList.toggle('below', isBelow);
    element.style.top = `${isBelow ? target.bottom + GAP : above}px`;
  }, [selector, isText]);

  return { box, place };
}

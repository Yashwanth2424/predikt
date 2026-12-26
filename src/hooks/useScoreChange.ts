import { useEffect, useLayoutEffect, useRef, useState } from 'react';

const WAIT = 450;
const COUNT = 900;
const SLIDE = 650;

let lastShown: number[] | null = null;

const isSame = (a: number[], b: number[]) => a.join() === b.join();
const easeOut = (t: number) => 1 - (1 - t) ** 3;

function firstScores(target: number[], before?: number[]) {
  const isCalm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (isCalm || (lastShown && isSame(lastShown, target))) return target;
  const start = before ?? lastShown;
  return start?.length === target.length ? start : target;
}

const rowsOf = (list: HTMLElement | null) => [
  ...(list?.querySelectorAll<HTMLElement>('[data-player]') ?? []),
];

// Counts the scores up to their new value, then slides the rows into the new order.
export function useScoreChange<T extends HTMLElement>(
  target: number[],
  before?: number[],
) {
  const [start] = useState(() => firstScores(target, before));
  const hasChange = !isSame(start, target);
  const [progress, setProgress] = useState(hasChange ? 0 : 1);
  const [isSettled, setIsSettled] = useState(!hasChange);
  const list = useRef<T>(null);
  const oldTops = useRef(new Map<string, number>());
  const targetKey = target.join();

  useEffect(() => {
    lastShown = targetKey.split(',').map(Number);
  }, [targetKey]);

  useEffect(() => {
    if (!hasChange) return;
    let frame = 0;
    const begin = performance.now() + WAIT;
    const count = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - begin) / COUNT));
      setProgress(easeOut(t));
      if (t < 1) {
        frame = requestAnimationFrame(count);
        return;
      }
      rowsOf(list.current).forEach((row) =>
        oldTops.current.set(row.dataset.player ?? '', row.offsetTop),
      );
      setIsSettled(true);
    };
    frame = requestAnimationFrame(count);
    return () => cancelAnimationFrame(frame);
  }, [hasChange]);

  useLayoutEffect(() => {
    rowsOf(list.current).forEach((row) => {
      const oldTop = oldTops.current.get(row.dataset.player ?? '');
      if (oldTop === undefined || oldTop === row.offsetTop) return;
      // Table rows can't be moved in every browser, but their cells can.
      const parts = row.matches('tr') ? [...row.children] : [row];
      parts.forEach((part) =>
        part.animate(
          [
            { transform: `translateY(${oldTop - row.offsetTop}px)` },
            { transform: 'none' },
          ],
          {
            duration: SLIDE,
            easing: 'cubic-bezier(0.45, 0.05, 0.25, 1)',
            fill: 'backwards',
          },
        ),
      );
    });
  }, [isSettled]);

  return {
    list,
    progress,
    shown: target.map((value, p) => Math.round(start[p] + (value - start[p]) * progress)),
    ranked: isSettled ? target : start,
  };
}

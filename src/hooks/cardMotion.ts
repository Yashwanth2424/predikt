import type { Card } from '../game/cards';
import { tabOf } from '../game/reducer';

// Cards that can move carry data-motion (a stable id) and data-card.
// Before a tap we remember where they are, after the update we animate the difference.

interface Snapshot {
  element: HTMLElement;
  card: Card;
  transform: string;
  marginLeft: string;
  x: number;
  y: number;
  width: number;
  height: number;
  frame: string;
}

interface Point {
  x: number;
  y: number;
}

const EASING = 'cubic-bezier(0.45, 0.05, 0.25, 1)';
const TRAVEL = 850;
const SHIFT = 600;

let before = new Map<string, Snapshot>();
let origin: Point | null = null;

const movingCards = () => document.querySelectorAll<HTMLElement>('[data-motion]');
const idOf = (element: HTMLElement) => element.dataset.motion ?? '';
const isInHand = (id: string) => id.startsWith('hand');

const centre = (element: Element) => {
  const box = element.getBoundingClientRect();
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};

export function rememberCards(tapped: Element) {
  before = new Map();
  origin = centre(tapped);
  movingCards().forEach((element) => {
    const { transform, marginLeft } = getComputedStyle(element);
    before.set(idOf(element), {
      element,
      card: element.dataset.card as Card,
      transform,
      marginLeft,
      ...centre(element),
      width: element.offsetWidth,
      height: element.offsetHeight,
      frame: isInHand(idOf(element))
        ? `fan-row ${element.closest('.fan')?.className}`
        : 'seat',
    });
  });
}

const rotationOnly = (transform: string) =>
  transform === 'none' ? '' : transform.replace(/,[^,]+,[^,]+\)$/, ',0,0)');

function flyBack(old: Snapshot, delay: number) {
  const target =
    document.querySelector(`.tray [data-card="${old.card}"]`) ??
    document.querySelector(`[data-tab="${tabOf(old.card)}"]`);
  if (!target) return;

  const { x, y } = centre(target);
  const scale = Math.min(1, target.getBoundingClientRect().height / old.height);
  const ghost = document.createElement('div');
  ghost.className = `ghost ${old.frame}`;
  ghost.setAttribute('aria-hidden', 'true');
  const face = old.element.cloneNode(true) as HTMLElement;
  face.removeAttribute('data-motion');
  face.removeAttribute('style');
  Object.assign(face.style, { width: `${old.width}px`, height: `${old.height}px` });
  Object.assign(ghost.style, {
    left: `${old.x - old.width / 2}px`,
    top: `${old.y - old.height / 2}px`,
  });
  ghost.append(face);
  document.body.append(ghost);

  const rotation = rotationOnly(old.transform);
  const animation = face.animate(
    [
      { transform: `translate(0, 0) scale(1) ${rotation}`, opacity: 1 },
      { opacity: 1, offset: 0.8 },
      {
        transform: `translate(${x - old.x}px, ${y - old.y}px) scale(${scale})`,
        opacity: 0.2,
      },
    ],
    { duration: TRAVEL, delay, easing: EASING, fill: 'both' },
  );
  animation.onfinish = () => ghost.remove();
  animation.oncancel = () => ghost.remove();
}

function flyIn(element: HTMLElement, from: Point) {
  const to = centre(element);
  const { transform } = getComputedStyle(element);
  const end = transform === 'none' ? '' : transform;
  element.animate(
    [
      {
        transform: `translate(${from.x - to.x}px, ${from.y - to.y}px) scale(0.6) ${end}`,
        zIndex: 9,
      },
      { transform: `translate(0, 0) scale(1) ${end}`, zIndex: 9 },
    ],
    { duration: TRAVEL, easing: EASING },
  );
}

function slideOver(element: HTMLElement, old: Snapshot) {
  const { transform, marginLeft } = getComputedStyle(element);
  if (transform === old.transform && marginLeft === old.marginLeft) return;
  element.animate(
    [
      { transform: old.transform, marginLeft: old.marginLeft },
      { transform, marginLeft },
    ],
    { duration: SHIFT, easing: 'ease-in-out' },
  );
}

export function animateCards({
  goingBack,
  playing,
}: {
  goingBack: boolean;
  playing: boolean;
}) {
  const tapped = origin;
  origin = null;
  if (!tapped || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const current = new Map([...movingCards()].map((element) => [idOf(element), element]));
  const returned = new Map<Card, Point>();
  if (goingBack) {
    let delay = 0;
    before.forEach((old, id) => {
      if (current.has(id)) return;
      const backInHand = document.querySelector(`.fan [data-card="${old.card}"]`);
      if (!isInHand(id) && backInHand) {
        returned.set(old.card, old);
        return;
      }
      flyBack(old, Math.min(delay, 350));
      delay += 35;
    });
  }

  current.forEach((element, id) => {
    const old = before.get(id);
    if (old) {
      slideOver(element, old);
      return;
    }
    const from = returned.get(element.dataset.card as Card);
    // While playing, the hand simply appears when it is my turn.
    if (playing && isInHand(id) && !from) return;
    flyIn(element, from ?? tapped);
  });
}

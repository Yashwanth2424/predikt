import { tabOf, type Card } from '../game/cards';
import { dealCards, isBeingDealt } from './dealing';

// Cards that can move carry data-motion (a stable id) and data-card.
// Before a tap we remember where they are, after the update we animate the difference.

interface Snapshot {
  element: HTMLElement;
  card: Card;
  transform: string;
  x: number;
  y: number;
  width: number;
  height: number;
  fontSize: string;
  frame: string;
}

interface Point {
  x: number;
  y: number;
}

const EASING = 'cubic-bezier(0.45, 0.05, 0.25, 1)';
const TRAVEL = 850;
const SHIFT = 450;
// My own card starts at once, so the game feels quick.
const QUICK = { duration: 430, easing: 'cubic-bezier(0.2, 0.75, 0.3, 1)' };
const OTHERS = { duration: 620, easing: 'cubic-bezier(0.3, 0.6, 0.3, 1)' };
export const COLLECT_TIME = 750;
// The same distance as .lifted in cards.css.
const LIFT = 24;

let before = new Map<string, Snapshot>();
let origin: Point | null = null;

// Movements of the table and where they end.
interface Travel {
  animation: Animation;
  end: Point;
  time: CSSNumberish | null;
}
const travels = new WeakMap<HTMLElement, Travel>();

export const movingCards = () => document.querySelectorAll<HTMLElement>('[data-motion]');
const idOf = (element: HTMLElement) => element.dataset.motion ?? '';
export const isCalm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const isInHand = (id: string) => id.startsWith('hand');

// Positions are measured from the top of the page, so scrolling doesn't change them.
const centre = (element: Element) => {
  const box = element.getBoundingClientRect();
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 + window.scrollY };
};

function snapshot(element: HTMLElement): Snapshot {
  const { transform, fontSize } = getComputedStyle(element);
  return {
    element,
    card: element.dataset.card as Card,
    transform,
    fontSize,
    ...centre(element),
    width: element.offsetWidth,
    height: element.offsetHeight,
    frame: isInHand(idOf(element))
      ? `fan-row ${element.closest('.fan')?.className}`
      : (element.closest('.seat, .place')?.className ?? 'seat'),
  };
}

export function rememberCards(tapped: Element) {
  before = new Map();
  origin = centre(tapped);
  origin.y -= window.scrollY;
  movingCards().forEach((element) => before.set(idOf(element), snapshot(element)));
}

const rotationOnly = (transform: string) =>
  transform === 'none' ? '' : transform.replace(/,[^,]+,[^,]+\)$/, ',0,0)');

function ghostOf(old: Snapshot) {
  const ghost = document.createElement('div');
  ghost.className = `ghost ${old.frame}`;
  ghost.setAttribute('aria-hidden', 'true');
  const face = old.element.cloneNode(true) as HTMLElement;
  face.removeAttribute('data-motion');
  face.removeAttribute('style');
  Object.assign(face.style, {
    width: `${old.width}px`,
    height: `${old.height}px`,
    fontSize: old.fontSize,
  });
  Object.assign(ghost.style, {
    left: `${old.x - old.width / 2}px`,
    top: `${old.y - old.height / 2 - window.scrollY}px`,
  });
  ghost.append(face);
  document.body.append(ghost);
  return { ghost, face };
}

function removeAfter(animation: Animation, ghost: HTMLElement) {
  animation.onfinish = () => ghost.remove();
  animation.oncancel = () => ghost.remove();
}

function flyBack(old: Snapshot, delay: number) {
  const target =
    document.querySelector(`.tray [data-card="${old.card}"]`) ??
    document.querySelector(`[data-tab="${tabOf(old.card)}"]`);
  if (!target) return;

  const { x, y } = centre(target);
  const scale = Math.min(1, target.getBoundingClientRect().height / old.height);
  const { ghost, face } = ghostOf(old);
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
  removeAfter(animation, ghost);
}

function slideToWinner(cards: Snapshot[]) {
  const winner = cards.find(({ element }) => element.classList.contains('winner'));
  if (!winner) return;
  for (const card of cards) {
    const { ghost, face } = ghostOf(card);
    if (card === winner) ghost.style.zIndex = '31';
    const gather = `translate(${winner.x - card.x}px, ${winner.y - card.y}px)`;
    const animation = face.animate(
      [
        { transform: 'none', opacity: card === winner ? 1 : 0.6, easing: EASING },
        { transform: gather, opacity: 1, offset: 0.65, easing: 'ease-in' },
        { transform: `${gather} translateY(22px) scale(0.3)`, opacity: 0 },
      ],
      { duration: COLLECT_TIME, fill: 'both' },
    );
    removeAfter(animation, ghost);
  }
}

export function collectTrick() {
  if (isCalm()) return;
  slideToWinner([...movingCards()].filter((e) => !isInHand(idOf(e))).map(snapshot));
}

function flyIn(
  element: HTMLElement,
  from: Point,
  speed = { duration: TRAVEL, easing: EASING },
) {
  const to = centre(element);
  const { transform } = getComputedStyle(element);
  const end = transform === 'none' ? '' : transform;
  const animation = element.animate(
    [
      {
        transform: `translate(${from.x - to.x}px, ${from.y - to.y}px) scale(0.6) ${end}`,
        zIndex: 9,
        opacity: 1,
      },
      { transform: `translate(0, 0) scale(1) ${end}`, zIndex: 9, opacity: 1 },
    ],
    { ...speed, fill: 'backwards' },
  );
  travels.set(element, { animation, end: to, time: null });
}

// Cards turn around the middle of their bottom edge, which also moves their centre.
const turnOffset = (matrix: DOMMatrix, height: number) => ({
  x: (-matrix.c * height) / 2,
  y: (-matrix.d * height) / 2,
});

function slideOver(element: HTMLElement, old: Snapshot) {
  const { transform } = getComputedStyle(element);
  const now = centre(element);
  const height = element.offsetHeight;
  const scale = old.width / element.offsetWidth;
  const hasMoved = Math.hypot(old.x - now.x, old.y - now.y) > 0.5;
  if (!hasMoved && transform === old.transform && scale === 1) return;

  const end = new DOMMatrix(transform);
  const start = new DOMMatrix(old.transform).scale(scale);
  const endTurn = turnOffset(end, height);
  const startTurn = turnOffset(start, height);
  start.e = old.x - now.x + end.e + endTurn.x - startTurn.x;
  start.f = old.y - now.y + end.f + endTurn.y - startTurn.y;
  element.animate([{ transform: start.toString() }, { transform: end.toString() }], {
    duration: SHIFT,
    easing: EASING,
    fill: 'backwards',
  });
}

// A quick second tap can come while cards still move. Measure where they will rest.
function cardsAtRest() {
  const current = new Map([...movingCards()].map((element) => [idOf(element), element]));
  current.forEach((element) =>
    element.getAnimations().forEach((animation) => {
      if (animation instanceof CSSAnimation) return;
      const travel = travels.get(element);
      if (travel?.animation === animation) travel.time = animation.currentTime;
      animation.cancel();
    }),
  );
  return current;
}

// A card that is still on its way to the same place just goes on.
function keepsFlying(element: HTMLElement) {
  const travel = travels.get(element);
  if (!travel || travel.time === null) return false;
  const { x, y } = centre(element);
  const { animation, end, time } = travel;
  travel.time = null;
  if (Math.hypot(end.x - x, end.y - y) > 1) return false;
  animation.play();
  animation.currentTime = time;
  return true;
}

const goneFromTable = (current: Map<string, HTMLElement>) =>
  [...before].filter(([id]) => !isInHand(id) && !current.has(id)).map(([, old]) => old);

export function animateCards({
  goingBack,
  playing,
}: {
  goingBack: boolean;
  playing: boolean;
}) {
  if (!origin || isCalm()) return;
  const tapped = { x: origin.x, y: origin.y + window.scrollY };
  origin = null;

  const current = cardsAtRest();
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

  if (!goingBack) slideToWinner(goneFromTable(current));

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

// For online games: cards move because a message arrived, not because of a tap.
export function rememberTable() {
  before = new Map();
  movingCards().forEach((element) => before.set(idOf(element), snapshot(element)));
}

export function animateTable() {
  // A message can arrive in the middle of the dealing. That must not stop it.
  if (isCalm() || [...movingCards()].some(isBeingDealt)) return;
  const current = cardsAtRest();
  slideToWinner(goneFromTable(current));

  const played = [...before].filter(([id]) => isInHand(id) && !current.has(id));
  let isNewHand = false;
  current.forEach((element, id) => {
    const old = before.get(id);
    if (old) {
      if (!keepsFlying(element)) slideOver(element, old);
      return;
    }
    if (isInHand(id)) {
      isNewHand = true;
      return;
    }
    const seat = element.closest('.seat, .place');
    const fromHand = played.find(([, { card }]) => card === element.dataset.card)?.[1];
    const isMine = seat?.classList.contains('player-0');
    const label = seat?.querySelector('b');
    if (isMine && fromHand) {
      const lift = fromHand.element.classList.contains('lifted') ? LIFT : 0;
      flyIn(element, { x: fromHand.x, y: fromHand.y - lift }, QUICK);
    } else if (label) flyIn(element, centre(label), OTHERS);
  });
  if (isNewHand) dealCards();
  before = new Map();
}

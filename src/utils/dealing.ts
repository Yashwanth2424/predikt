import { isCalm, movingCards } from './cardMotion';

export const SHUFFLE_TIME = 700;
const FLIGHT = 520;
const PAUSE = 80;
const TURN = 130;
const LONGEST_WAVE = 320;
const EASING = 'cubic-bezier(0.25, 0.65, 0.3, 1)';
// How big a card is in the pile of another player, compared to the deck.
const PILE_SIZE = 0.34;

// A game with many cards is dealt faster, so nobody waits long.
export const dealGap = (cards: number) => Math.min(130, 1800 / cards);

const waveGap = (cards: number) => Math.min(60, LONGEST_WAVE / cards);

const allDealt = (cards: number, players: number) =>
  SHUFFLE_TIME + dealGap(cards * players) * (cards * players - 1) + FLIGHT + PAUSE;

// Until all cards are dealt and my own cards are turned over.
export const dealTime = (cards: number, players: number) =>
  allDealt(cards, players) + waveGap(cards) * (cards - 1) + TURN * 2 + 250;

const centre = (element: Element) => {
  const box = element.getBoundingClientRect();
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};

function newBack(place: { left: string; top: string }) {
  const back = document.createElement('i');
  back.className = 'card-back';
  Object.assign(back.style, place);
  return back;
}

const fly = (back: HTMLElement, end: string, delay: number) =>
  back.animate(
    [
      { visibility: 'visible', transform: 'translate(0, 0) rotate(0deg) scale(1)' },
      { visibility: 'visible', transform: end },
    ],
    { duration: FLIGHT, delay, easing: EASING, fill: 'forwards' },
  );

// The cards slide off the deck face down, one for each player in turn.
// When everyone has their cards, mine turn over from left to right.
export function dealCards() {
  const deck = document.querySelector<HTMLElement>('.deck');
  const layer = document.querySelector('.deal .flying');
  if (!deck || !layer || isCalm()) return;
  layer.replaceChildren();

  // Measures everything first. Measuring between the changes would be slow.
  const from = centre(deck);
  const corner = layer.getBoundingClientRect();
  const deckWidth = deck.offsetWidth;
  const place = {
    left: `${from.x - corner.x - deckWidth / 2}px`,
    top: `${from.y - corner.y - deck.offsetHeight / 2}px`,
  };
  const hand = [...movingCards()].filter((e) => e.dataset.motion?.startsWith('hand'));
  const seats = [...document.querySelectorAll<HTMLElement>('.deal [data-pile]')];
  const gap = dealGap(hand.length * seats.length);
  const turning = allDealt(hand.length, seats.length);
  const seatPlaces = seats.map(centre);
  const cardPlaces = hand.map((card) => ({
    to: centre(card),
    rest: getComputedStyle(card).transform,
    scale: card.offsetWidth / deckWidth,
  }));
  const backs: HTMLElement[] = [];

  hand.forEach((card, i) => {
    const { rest, scale } = cardPlaces[i];
    seats.forEach((seat, s) => {
      const isMine = seat.dataset.pile === '0';
      const to = isMine ? cardPlaces[i].to : seatPlaces[s];
      const delay = SHUFFLE_TIME + (i * seats.length + s) * gap;
      const back = newBack(place);
      backs.push(back);
      const move = `translate(${to.x - from.x}px, ${to.y - from.y}px)`;
      if (!isMine) {
        const tilt = 180 + ((i * 37) % 30) - 15;
        fly(back, `${move} rotate(${tilt}deg) scale(${PILE_SIZE})`, delay);
        return;
      }

      const { a, b } = new DOMMatrix(rest);
      const angle = (Math.atan2(b, a) * 180) / Math.PI;
      const end = `${move} rotate(${angle}deg) scale(${scale})`;
      const turn = turning + i * waveGap(hand.length);
      fly(back, end, delay);
      back.animate(
        [{ transform: `${end} scaleX(1)` }, { transform: `${end} scaleX(0)` }],
        { duration: TURN, delay: turn, easing: 'ease-in', fill: 'forwards' },
      );
      card.animate(
        [{ transform: `${rest} scaleX(0)` }, { transform: `${rest} scaleX(1)` }],
        {
          id: 'deal',
          duration: TURN,
          delay: turn + TURN,
          easing: 'ease-out',
          fill: 'backwards',
        },
      );
    });
  });
  layer.append(...backs);
}

export const isBeingDealt = (element: Element) =>
  element.getAnimations().some(({ id }) => id === 'deal');

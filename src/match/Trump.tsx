import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { SuitIcon } from '../components/Icons';
import { PlayingCard } from '../components/PlayingCard';
import { SUIT_NAMES } from '../game/cards';
import type { MatchView } from '../game/protocol';
import { trumpText } from './texts';

const HOLD = 1500;
const FLY = 420;

interface ChipProps {
  match: MatchView;
  isHidden: boolean;
  onClick: () => void;
}

export function TrumpChip({ match, isHidden, onClick }: ChipProps) {
  const { trump, turnedUp, phase } = match;
  return (
    <button
      type="button"
      className="trump-chip"
      style={isHidden ? { visibility: 'hidden' } : undefined}
      onClick={onClick}
    >
      {turnedUp && <PlayingCard card={turnedUp} aria-hidden />}
      <span>
        <small>Trump</small>
        {trump ? SUIT_NAMES[trump] : phase === 'trump' ? 'Open' : 'None'}
        <span className="visually-hidden">. Show the card</span>
      </span>
    </button>
  );
}

function flight(from: string, to: Element) {
  const start = document.querySelector(from)?.getBoundingClientRect();
  if (!start) return 'scale(0.3)';
  const end = to.getBoundingClientRect();
  const x = start.x + start.width / 2 - end.x - end.width / 2;
  const y = start.y + start.height / 2 - end.y - end.height / 2;
  return `translate(${x}px, ${y}px) scale(${Math.min(1, start.height / end.height)})`;
}

interface CardProps {
  match: MatchView;
  isNew: boolean;
  onClose: () => void;
}

// Shows the trump card big for a moment, then lets it fly back to its small place.
export function TrumpCard({ match, isNew, onClose }: CardProps) {
  const { trump, turnedUp } = match;
  const card = useRef<HTMLButtonElement>(null);
  const [isClosing, setIsClosing] = useState(false);
  const close = useEffectEvent(onClose);

  useEffect(() => {
    const element = card.current;
    if (!element) return;
    const isCalm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const small = flight(isClosing || !isNew ? '.trump-chip' : '.deck', element);
    const turned = isNew && !isClosing ? 'rotateY(90deg)' : 'rotateY(0deg)';
    const frames = [
      { transform: `${small} ${turned}`, opacity: isClosing ? 0.3 : 1 },
      { transform: 'none', opacity: 1 },
    ];
    const animation = element.animate(isClosing ? frames.reverse() : frames, {
      duration: isCalm ? 0 : FLY,
      easing: 'cubic-bezier(0.45, 0.05, 0.25, 1)',
      fill: 'both',
    });
    const timer = window.setTimeout(
      () => (isClosing ? close() : setIsClosing(true)),
      isClosing ? FLY : FLY + HOLD,
    );
    return () => {
      window.clearTimeout(timer);
      animation.cancel();
    };
  }, [isClosing, isNew]);

  return (
    <button
      ref={card}
      type="button"
      className={isNew ? 'trump-card new' : 'trump-card'}
      onClick={() => setIsClosing(true)}
    >
      {turnedUp && <PlayingCard card={turnedUp} text="name" />}
      <span role="status">
        {trump && <SuitIcon suit={trump} />}
        {trumpText(match)}
      </span>
    </button>
  );
}

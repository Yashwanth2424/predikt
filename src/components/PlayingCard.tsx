import type { ReactNode } from 'react';
import { cardName, colourOf, faceOf, type Card } from '../game/cards';

interface Props {
  card: Card;
  text?: 'face' | 'name';
  state?: 'picked' | 'blocked' | 'hint' | 'winner' | 'beaten';
  label?: string;
  motionId?: string;
  children?: ReactNode;
  onClick?: () => void;
}

export function PlayingCard({
  card,
  text = 'face',
  state,
  label = cardName(card),
  motionId,
  children,
  onClick,
}: Props) {
  const className = ['card', `card-${colourOf(card)}`, state].filter(Boolean).join(' ');
  const content = (
    <>
      {text === 'name' && card.length === 1 ? cardName(card) : faceOf(card)}
      {children}
    </>
  );
  const data = { 'data-face': faceOf(card), 'data-card': card, 'data-motion': motionId };

  if (!onClick) {
    return (
      <span className={className} {...data}>
        {content}
      </span>
    );
  }
  return (
    <button
      type="button"
      className={className}
      aria-label={label}
      onClick={onClick}
      {...data}
    >
      {content}
    </button>
  );
}

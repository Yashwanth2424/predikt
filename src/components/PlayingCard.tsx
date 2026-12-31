import type { ReactNode } from 'react';
import { cardName, colourOf, faceOf, isSpecial, type Card } from '../game/cards';
import { MistIcon, OracleIcon } from './Icons';

interface Props {
  card: Card;
  text?: 'face' | 'name';
  state?: 'picked' | 'blocked' | 'hint' | 'winner' | 'beaten';
  label?: string;
  motionId?: string;
  'aria-hidden'?: boolean;
  children?: ReactNode;
  onClick?: () => void;
}

export function PlayingCard({
  card,
  text = 'face',
  state,
  label = cardName(card),
  motionId,
  'aria-hidden': isDecoration,
  children,
  onClick,
}: Props) {
  const className = ['card', `card-${colourOf(card)}`, state].filter(Boolean).join(' ');
  const content = (
    <>
      {!isSpecial(card) ? (
        faceOf(card)
      ) : text === 'name' ? (
        cardName(card)
      ) : card === 'W' ? (
        <OracleIcon />
      ) : (
        <MistIcon />
      )}
      {children}
    </>
  );
  const data = { 'data-face': faceOf(card), 'data-card': card, 'data-motion': motionId };

  if (!onClick) {
    return (
      <span
        className={className}
        aria-hidden={isDecoration}
        {...(isSpecial(card) && text === 'face' && { role: 'img', 'aria-label': label })}
        {...data}
      >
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

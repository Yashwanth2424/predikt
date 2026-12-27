import type { CSSProperties } from 'react';
import type { Card } from '../game/cards';
import { PlayingCard } from './PlayingCard';

const TILT = 9;

export const FannedCards = ({ cards }: { cards: Card[] }) => (
  <span className="fanned" aria-hidden="true">
    {cards.map((card, i) => (
      <span
        key={card}
        style={{ '--turn': `${(i - (cards.length - 1) / 2) * TILT}deg` } as CSSProperties}
      >
        <PlayingCard card={card} />
      </span>
    ))}
  </span>
);

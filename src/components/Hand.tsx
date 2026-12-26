import { cardName, sortCards } from '../game/cards';
import { useApp } from '../hooks/useApp';
import { Fan } from './Fan';
import { PlayingCard } from './PlayingCard';

export function Hand({ small }: { small?: boolean }) {
  const { hand } = useApp().game;
  return (
    <Fan
      cards={sortCards(hand)}
      small={small}
      renderCard={(card) => <PlayingCard card={card} label={cardName(card)} />}
    />
  );
}

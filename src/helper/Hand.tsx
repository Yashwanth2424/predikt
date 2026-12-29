import { Fan } from '../components/Fan';
import { PlayingCard } from '../components/PlayingCard';
import { cardName, sortCards } from '../game/cards';
import { useHelper } from './useHelper';

export function Hand({ small }: { small?: boolean }) {
  const { hand } = useHelper().game;
  return (
    <Fan
      cards={sortCards(hand)}
      small={small}
      renderCard={(card) => <PlayingCard card={card} label={cardName(card)} />}
    />
  );
}

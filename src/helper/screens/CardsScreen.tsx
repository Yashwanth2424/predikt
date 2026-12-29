import { Fan } from '../../components/Fan';
import { Heading, Screen } from '../../components/Layout';
import { PlayingCard } from '../../components/PlayingCard';
import { cardName, isSpecial, type Card } from '../../game/cards';
import { plural } from '../../utils/text';
import { CardPicker } from '../CardPicker';
import { copiesLeft, countInHand } from '../game';
import { useHelper } from '../useHelper';

export function CardsScreen() {
  const { game, past, note, dispatch } = useHelper();
  const missing = game.round - game.hand.length;

  const stateOf = (card: Card) => {
    if (!isSpecial(card) && countInHand(game, card)) return 'picked';
    return copiesLeft(game, card) > 0 ? undefined : 'blocked';
  };

  return (
    <Screen
      className="cards-screen"
      back={{ label: 'Back', onClick: () => dispatch({ type: 'back' }) }}
      next={{
        label: missing
          ? `Add ${missing} more ${missing === 1 ? 'card' : 'cards'}`
          : 'Next',
        onClick: () => dispatch({ type: 'next' }),
        disabled: missing > 0,
      }}
    >
      <Heading title="Add your cards">
        <span className={note ? 'warning' : undefined} role="status">
          {note || `${game.hand.length} of ${plural(game.round, 'card')}`}
        </span>
      </Heading>
      <Fan
        cards={game.hand}
        emptySlots={missing}
        renderCard={(card) => (
          <PlayingCard
            card={card}
            label={`Remove ${cardName(card)}`}
            onClick={() => dispatch({ type: 'removeCard', card })}
          />
        )}
      />
      <div className="links">
        <button
          type="button"
          className="link"
          disabled={!past.length}
          onClick={() => dispatch({ type: 'undo' })}
        >
          Undo
        </button>
        <button
          type="button"
          className="link"
          disabled={!game.hand.length}
          onClick={() => dispatch({ type: 'clearHand' })}
        >
          Clear all
        </button>
      </div>
      <CardPicker
        stateOf={stateOf}
        noteFor={(card) =>
          `${countInHand(game, card)} in hand, ${copiesLeft(game, card)} left`
        }
        onPick={(card) => dispatch({ type: 'toggleCard', card })}
      />
    </Screen>
  );
}

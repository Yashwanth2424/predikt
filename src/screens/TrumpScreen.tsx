import { CardPicker } from '../components/CardPicker';
import { Heading, Screen } from '../components/Layout';
import { SUIT_NAMES, SUITS, type Card } from '../game/cards';
import { countInHand, isLastRound, isTrumpKnown } from '../game/game';
import { useApp } from '../hooks/useApp';

function DealersChoice() {
  const { game, dispatch } = useApp();
  return (
    <>
      <Heading title="A Wizard! Which colour did the dealer choose?">
        That colour is trump.
      </Heading>
      <div className="tray tray-colours">
        {SUITS.map((suit) => (
          <button
            key={suit}
            type="button"
            className={`card card-${suit}${suit === game.dealersChoice ? ' picked' : ''}`}
            onClick={() => dispatch({ type: 'chooseTrump', suit })}
          >
            {SUIT_NAMES[suit]}
          </button>
        ))}
      </div>
      <div className="links">
        <button
          type="button"
          className="link"
          onClick={() => dispatch({ type: 'clearTurnedUp' })}
        >
          It was a different card
        </button>
      </div>
    </>
  );
}

function TurnedUpCard() {
  const { game, note, dispatch } = useApp();
  const stateOf = (card: Card) => {
    if (card === game.turnedUp) return 'picked';
    const copies = card.length === 1 ? 4 : 1;
    return countInHand(game, card) >= copies ? 'blocked' : undefined;
  };
  return (
    <>
      <Heading title="Which card was turned up?">
        Pick its colour, then tap the card. It decides the trump colour.
      </Heading>
      <CardPicker
        stateOf={stateOf}
        onPick={(card) => dispatch({ type: 'turnUp', card })}
      />
      <p className="note" role="status">
        {note}
      </p>
    </>
  );
}

export function TrumpScreen() {
  const { game, dispatch } = useApp();
  return (
    <Screen
      back={{ label: 'Back', onClick: () => dispatch({ type: 'back' }) }}
      next={{
        label: 'Next',
        onClick: () => dispatch({ type: 'next' }),
        disabled: !isTrumpKnown(game),
      }}
    >
      {isLastRound(game) ? (
        <Heading title="No trump this time">
          This is the last round. All cards are dealt, so there is no trump colour.
        </Heading>
      ) : game.turnedUp === 'W' ? (
        <DealersChoice />
      ) : (
        <TurnedUpCard />
      )}
    </Screen>
  );
}

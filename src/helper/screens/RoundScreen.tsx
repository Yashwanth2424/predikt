import { Heading, Screen } from '../../components/Layout';
import { roundsFor } from '../../game/cards';
import { range } from '../game';
import { useHelper } from '../useHelper';

export function RoundScreen() {
  const { game, dispatch } = useHelper();
  return (
    <Screen
      back={{ label: 'Back', onClick: () => dispatch({ type: 'back' }) }}
      next={{ label: 'Next', onClick: () => dispatch({ type: 'next' }) }}
    >
      <Heading title="Which round is it?">
        {game.scores.length
          ? '✓ Already on the score sheet'
          : 'One more card in every round'}
      </Heading>
      <div className="numbers">
        {range(roundsFor(game.players)).map((i) => (
          <button
            key={i}
            type="button"
            className={i + 1 === game.round ? 'selected' : undefined}
            aria-label={`Round ${i + 1}`}
            onClick={() => dispatch({ type: 'setRound', round: i + 1 })}
          >
            {i + 1}
            {game.scores.some((s) => s.round === i + 1) && <small>✓</small>}
          </button>
        ))}
      </div>
      <button
        type="button"
        className="link centred"
        onClick={() => dispatch({ type: 'enterScore', returnToGame: true })}
      >
        Enter scores only
      </button>
    </Screen>
  );
}

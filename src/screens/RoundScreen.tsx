import { Heading, Screen } from '../components/Layout';
import { range, roundsFor } from '../game/game';
import { useApp } from '../hooks/useApp';

export function RoundScreen() {
  const { game, dispatch } = useApp();
  return (
    <Screen
      back={{ label: 'Back', onClick: () => dispatch({ type: 'back' }) }}
      next={{ label: 'Next', onClick: () => dispatch({ type: 'next' }) }}
    >
      <Heading title="Which round is it?">
        {game.scores.length
          ? 'Rounds with a tick are already on the score sheet.'
          : 'The round number is also how many cards you get.'}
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
        Skip the cards, just enter the scores
      </button>
    </Screen>
  );
}

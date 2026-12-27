import type { CSSProperties } from 'react';
import { Avatar } from '../components/Avatar';
import { Heading, Screen } from '../components/Layout';
import { Ranking } from '../components/Ranking';
import { allNames, playerName, range, roundsFor } from '../game/game';
import { points, signed, totals, winnerTitle } from '../game/scores';
import { useApp } from '../hooks/useApp';

function ScoreSheet() {
  const { game, dispatch } = useApp();
  return (
    <>
      <h2>Every round</h2>
      <p className="sheet-hint">Won / predicted, then points. Tap a round to fix it.</p>
      <div className="sheet" style={{ '--players': game.players } as CSSProperties}>
        <div>
          <span />
          {range(game.players).map((p) => (
            <Avatar key={p} player={p} name={playerName(game, p)} />
          ))}
        </div>
        {game.scores.map(({ round, said, won }) => (
          <button
            key={round}
            type="button"
            aria-label={`Fix round ${round}`}
            onClick={() => dispatch({ type: 'editScore', round })}
          >
            <strong>{round}</strong>
            {said.map((prediction, p) => (
              <span key={p} className={prediction === won[p] ? 'exact' : 'missed'}>
                <small>
                  {won[p]}/{prediction}
                </small>
                {signed(points(prediction, won[p]))}
              </span>
            ))}
          </button>
        ))}
      </div>
    </>
  );
}

export function ScoresScreen() {
  const { game, dispatch } = useApp();
  const scores = totals(game.scores, game.players);
  const played = game.scores.length;
  const rounds = roundsFor(game.players);
  const isOver = played === rounds;

  const progress = () => {
    if (!played)
      return 'No rounds yet. They appear here by themselves when you finish one.';
    return isOver
      ? `All ${rounds} rounds are finished.`
      : `${played} of ${rounds} rounds played.`;
  };

  return (
    <Screen
      back={{ label: 'Close', onClick: () => dispatch({ type: 'closePanel' }) }}
      next={{
        label: isOver ? 'New game' : 'Enter a round by hand',
        onClick: () =>
          dispatch(
            isOver ? { type: 'askNewGame' } : { type: 'enterScore', returnToGame: false },
          ),
      }}
    >
      <Heading title={isOver ? winnerTitle(allNames(game), scores) : 'Scores'}>
        {progress()}
      </Heading>
      <Ranking
        names={allNames(game)}
        totals={scores}
        hasScores={played > 0}
        isOver={isOver}
      />
      {played > 0 && (
        <>
          <ScoreSheet />
          <button
            type="button"
            className="link centred"
            onClick={() => dispatch({ type: 'askNewGame' })}
          >
            Start a new game
          </button>
        </>
      )}
    </Screen>
  );
}

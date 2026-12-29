import type { CSSProperties } from 'react';
import { Avatar } from '../../components/Avatar';
import { Heading, Screen } from '../../components/Layout';
import { Ranking } from '../../components/Ranking';
import { roundsFor } from '../../game/cards';
import { points, signed, totals, winnerTitle } from '../../game/scores';
import { allNames, playerName, range } from '../game';
import { useHelper } from '../useHelper';

function ScoreSheet() {
  const { game, dispatch } = useHelper();
  return (
    <>
      <h2>Rounds</h2>
      <p className="sheet-hint">Won / predicted · Tap a round to edit</p>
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
            aria-label={`Edit round ${round}`}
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
  const { game, dispatch } = useHelper();
  const scores = totals(game.scores, game.players);
  const played = game.scores.length;
  const rounds = roundsFor(game.players);
  const isOver = played === rounds;

  const progress = () => {
    if (!played) return 'No rounds played yet';
    return isOver ? 'Final scores' : `${played} of ${rounds} rounds`;
  };

  return (
    <Screen
      back={{ label: 'Close', onClick: () => dispatch({ type: 'closePanel' }) }}
      next={{
        label: isOver ? 'New game' : 'Add a round',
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
            New game
          </button>
        </>
      )}
    </Screen>
  );
}

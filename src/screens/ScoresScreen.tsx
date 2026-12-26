import type { CSSProperties } from 'react';
import { Avatar } from '../components/Avatar';
import { CrownIcon } from '../components/Icons';
import { Heading, Screen } from '../components/Layout';
import { playerName, range, roundsFor, type Game } from '../game/game';
import { plainScore, points, rankPlayers, signed, totals } from '../game/scores';
import { useApp } from '../hooks/useApp';
import { useScoreChange } from '../hooks/useScoreChange';

function winnerTitle(game: Game, leaders: number[]) {
  const names = leaders.map((p) => playerName(game, p));
  if (names.length > 1) {
    return `${names.slice(0, -1).join(', ')} and ${names.at(-1)} share the win!`;
  }
  return leaders[0] === 0 ? 'You win the game!' : `${names[0]} wins the game!`;
}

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
            <Avatar key={p} player={p} />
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
  const { list, shown, ranked } = useScoreChange<HTMLOListElement>(scores);
  const best = Math.max(...ranked);
  const played = game.scores.length;
  const rounds = roundsFor(game.players);
  const isOver = played === rounds;
  const ranking = rankPlayers(ranked);
  const top = Math.max(...scores);
  const leaders = rankPlayers(scores).filter((p) => scores[p] === top);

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
      <Heading title={isOver ? winnerTitle(game, leaders) : 'Scores'}>
        {progress()}
      </Heading>
      <ol ref={list} className={isOver ? 'ranking final' : 'ranking'}>
        {ranking.map((p) => {
          const isLeader = played > 0 && ranked[p] === best;
          return (
            <li key={p} data-player={p} className={isLeader ? 'leader' : undefined}>
              <em>{ranked.filter((s) => s > ranked[p]).length + 1}</em>
              <Avatar player={p} />
              <span>{playerName(game, p)}</span>
              {isLeader && <CrownIcon />}
              <b>{plainScore(shown[p])}</b>
            </li>
          );
        })}
      </ol>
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

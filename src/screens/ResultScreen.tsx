import { Heading, Screen } from '../components/Layout';
import {
  isLastRound,
  playerName,
  plural,
  predictionOf,
  range,
  replay,
} from '../game/game';
import {
  explainPoints,
  points,
  plainScore,
  rankPlayers,
  signed,
  totals,
} from '../game/scores';
import { useApp } from '../hooks/useApp';
import { useScoreChange } from '../hooks/useScoreChange';

export function ResultScreen() {
  const { game, note, dispatch } = useApp();
  const { players, round, scores } = game;
  const { wins } = replay(game);
  const said = range(players).map((p) => predictionOf(game, p) ?? 0);
  const gained = range(players).map((p) => points(said[p], wins[p]));
  const { list, progress, shown, ranked } = useScoreChange<HTMLTableSectionElement>(
    totals(scores, players),
    totals(
      scores.filter((s) => s.round !== round),
      players,
    ),
  );
  return (
    <Screen
      back={{ label: 'Undo', onClick: () => dispatch({ type: 'undo' }) }}
      next={{
        label: isLastRound(game) ? 'See the winner' : 'Next round',
        onClick: () => dispatch({ type: 'next' }),
      }}
    >
      <Heading title={gained[0] > 0 ? 'Exactly right!' : 'Round finished'}>
        You said {said[0]} and won {plural(wins[0], 'trick')}.
      </Heading>
      <div className="points">
        <span className="visually-hidden">{signed(gained[0])}</span>
        <span aria-hidden="true">{signed(Math.round(gained[0] * progress))}</span>
        <small>points for you this round</small>
        <small>{explainPoints(said[0], wins[0])}</small>
      </div>
      <table className="results">
        <thead>
          <tr>
            <th>Player</th>
            <th>Said</th>
            <th>Won</th>
            <th>Points</th>
            <th>Total</th>
          </tr>
        </thead>
        <tbody ref={list}>
          {rankPlayers(ranked).map((p) => (
            <tr key={p} data-player={p} className={`player-${p}`}>
              <td>
                <i />
                {playerName(game, p)}
              </td>
              <td>{said[p]}</td>
              <td>{wins[p]}</td>
              <td>{signed(gained[p])}</td>
              <td>{plainScore(shown[p])}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="note" role="status">
        {note}
      </p>
    </Screen>
  );
}

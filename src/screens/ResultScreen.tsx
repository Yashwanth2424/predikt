import { Heading, Screen } from '../components/Layout';
import {
  isLastRound,
  playerName,
  plural,
  predictionOf,
  range,
  replay,
} from '../game/game';
import { explainPoints, points, signed } from '../game/scores';
import { useApp } from '../hooks/useApp';

export function ResultScreen() {
  const { game, note, dispatch } = useApp();
  const { wins } = replay(game);
  const said = (player: number) => predictionOf(game, player) ?? 0;
  const mine = points(said(0), wins[0]);
  return (
    <Screen
      back={{ label: 'Undo', onClick: () => dispatch({ type: 'undo' }) }}
      next={{
        label: isLastRound(game) ? 'See the winner' : 'Next round',
        onClick: () => dispatch({ type: 'next' }),
      }}
    >
      <Heading title={mine > 0 ? 'Exactly right!' : 'Round finished'}>
        You said {said(0)} and won {plural(wins[0], 'trick')}.
      </Heading>
      <div className="points">
        {signed(mine)}
        <small>points for you this round</small>
        <small>{explainPoints(said(0), wins[0])}</small>
      </div>
      <table className="results">
        <thead>
          <tr>
            <th>Player</th>
            <th>Said</th>
            <th>Won</th>
            <th>Points</th>
          </tr>
        </thead>
        <tbody>
          {range(game.players).map((p) => (
            <tr key={p} className={`player-${p}`}>
              <td>
                <i />
                {playerName(game, p)}
              </td>
              <td>{said(p)}</td>
              <td>{wins[p]}</td>
              <td>{signed(points(said(p), wins[p]))}</td>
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

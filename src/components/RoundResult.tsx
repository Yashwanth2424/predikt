import { plural } from '../game/game';
import {
  explainPoints,
  plainScore,
  points,
  rankPlayers,
  signed,
  totals,
  type RoundScore,
} from '../game/scores';
import { useScoreChange } from '../hooks/useScoreChange';
import { Heading } from './Layout';

interface Props {
  names: string[];
  scores: RoundScore[];
  round: number;
}

export function RoundResult({ names, scores, round }: Props) {
  const players = names.length;
  const result = scores.find((s) => s.round === round);
  const earlier = scores.filter((s) => s !== result);
  const { list, progress, shown, ranked } = useScoreChange<HTMLTableSectionElement>(
    totals(scores, players),
    totals(earlier, players),
  );
  if (!result) return null;
  const { said, won } = result;
  const gained = said.map((prediction, p) => points(prediction, won[p]));
  return (
    <>
      <Heading title={gained[0] > 0 ? 'Exactly right!' : 'Round finished'}>
        You said {said[0]} and won {plural(won[0], 'trick')}.
      </Heading>
      <div className="points">
        <span className="visually-hidden">{signed(gained[0])}</span>
        <span aria-hidden="true">{signed(Math.round(gained[0] * progress))}</span>
        <small>points for you this round</small>
        <small>{explainPoints(said[0], won[0])}</small>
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
                {names[p]}
              </td>
              <td>{said[p]}</td>
              <td>{won[p]}</td>
              <td>{signed(gained[p])}</td>
              <td>{plainScore(shown[p])}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

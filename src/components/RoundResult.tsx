import type { CSSProperties } from 'react';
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
import { joinNames } from '../utils/text';
import { Avatar } from './Avatar';
import { Confetti } from './Confetti';
import { CrownIcon } from './Icons';
import { Heading } from './Layout';

interface Props {
  names: string[];
  scores: RoundScore[];
  round: number;
  // Their rows grow a little to make space for the emoji.
  reacting?: number[];
}

export function RoundResult({ names, scores, round, reacting = [] }: Props) {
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
  const best = Math.max(...gained);
  const winners =
    best > 0 ? names.map((_, p) => p).filter((p) => gained[p] === best) : [];
  return (
    <>
      {gained[0] > 0 && <Confetti />}
      <Heading title={gained[0] > 0 ? 'Perfect prediction!' : `Round ${round} over`}>
        You predicted {said[0]} and won {won[0]}
      </Heading>
      <div className="points">
        <span className="visually-hidden">{signed(gained[0])}</span>
        <span aria-hidden="true">{signed(Math.round(gained[0] * progress))}</span>
        <small>points this round</small>
        <small>{explainPoints(said[0], won[0])}</small>
      </div>
      {winners.length > 0 && (
        <div className={winners.length > 1 ? 'round-winner' : 'round-winner single'}>
          <p>
            <CrownIcon label="" />
            {winners.length > 1 ? 'Round winners' : 'Round winner'}
          </p>
          <b>{signed(best)}</b>
          {winners.length > 3 ? (
            <strong>{joinNames(winners.map((p) => names[p]))}</strong>
          ) : (
            <ul>
              {winners.map((p) => (
                <li key={p}>
                  <Avatar player={p} name={names[p]} />
                  <span>{names[p]}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      <table className="results" style={{ '--rows': players } as CSSProperties}>
        <thead>
          <tr>
            <th>Player</th>
            <th>Goal</th>
            <th>Won</th>
            <th>Points</th>
            <th>Total</th>
          </tr>
        </thead>
        <tbody ref={list}>
          {rankPlayers(ranked).map((p) => (
            <tr
              key={p}
              data-player={p}
              className={[
                `player-${p}`,
                winners.includes(p) && 'best',
                reacting.includes(p) && 'reacting',
              ]
                .filter(Boolean)
                .join(' ')}
            >
              <td>
                <i />
                <span data-seat={p} data-bubble="after">
                  {names[p]}
                </span>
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

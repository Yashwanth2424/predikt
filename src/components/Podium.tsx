import type { CSSProperties } from 'react';
import { plainScore, rankPlayers } from '../game/scores';
import { Avatar } from './Avatar';
import { Confetti } from './Confetti';
import { CrownIcon } from './Icons';

interface Props {
  names: string[];
  totals: number[];
}

export function Podium({ names, totals }: Props) {
  const order = rankPlayers(totals);
  const placeOf = (p: number) => totals.filter((score) => score > totals[p]).length + 1;
  return (
    <>
      <Confetti />
      <ol className="podium">
        {order.slice(0, 3).map((p, i) => (
          <li
            key={p}
            data-seat={p}
            className={`step-${placeOf(p)}`}
            style={{ '--order': i } as CSSProperties}
          >
            {placeOf(p) === 1 && <CrownIcon label="Winner" />}
            <Avatar player={p} name={names[p]} />
            <span>{names[p]}</span>
            <div>
              <em>{placeOf(p)}</em>
              <b>{plainScore(totals[p])}</b>
            </div>
          </li>
        ))}
      </ol>
      {order.length > 3 && (
        <ol className="ranking">
          {order.slice(3).map((p) => (
            <li key={p} data-seat={p}>
              <em>{placeOf(p)}</em>
              <Avatar player={p} name={names[p]} />
              <span>{names[p]}</span>
              <b>{plainScore(totals[p])}</b>
            </li>
          ))}
        </ol>
      )}
    </>
  );
}

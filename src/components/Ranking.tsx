import type { CSSProperties } from 'react';
import { plainScore, rankPlayers } from '../game/scores';
import { Avatar } from './Avatar';
import { CrownIcon } from './Icons';
import { Podium } from './Podium';

interface Props {
  names: string[];
  totals: number[];
  hasScores: boolean;
  isOver: boolean;
}

export function Ranking({ names, totals, hasScores, isOver }: Props) {
  if (isOver) return <Podium names={names} totals={totals} />;
  const best = Math.max(...totals);
  return (
    <ol className="ranking" style={{ '--rows': names.length } as CSSProperties}>
      {rankPlayers(totals).map((p) => {
        const isLeader = hasScores && totals[p] === best;
        return (
          <li key={p} className={isLeader ? 'leader' : undefined}>
            <em>{totals.filter((s) => s > totals[p]).length + 1}</em>
            <Avatar player={p} name={names[p]} isSeat />
            <span>{names[p]}</span>
            {isLeader && <CrownIcon />}
            <b>{plainScore(totals[p])}</b>
          </li>
        );
      })}
    </ol>
  );
}

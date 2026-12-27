import { plainScore, rankPlayers } from '../game/scores';
import { Avatar } from './Avatar';
import { CrownIcon } from './Icons';

interface Props {
  names: string[];
  totals: number[];
  hasScores: boolean;
  isOver: boolean;
}

export function Ranking({ names, totals, hasScores, isOver }: Props) {
  const best = Math.max(...totals);
  return (
    <ol className={isOver ? 'ranking final' : 'ranking'}>
      {rankPlayers(totals).map((p) => {
        const isLeader = hasScores && totals[p] === best;
        return (
          <li key={p} className={isLeader ? 'leader' : undefined}>
            <em>{totals.filter((s) => s > totals[p]).length + 1}</em>
            <Avatar player={p} name={names[p]} />
            <span>{names[p]}</span>
            {isLeader && <CrownIcon />}
            <b>{plainScore(totals[p])}</b>
          </li>
        );
      })}
    </ol>
  );
}

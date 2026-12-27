import { plainScore, rankPlayers } from '../game/scores';
import { useScoreChange } from '../hooks/useScoreChange';
import { Avatar } from './Avatar';
import { CrownIcon } from './Icons';

interface Props {
  names: string[];
  totals: number[];
  hasScores: boolean;
  isOver: boolean;
}

export function Ranking({ names, totals, hasScores, isOver }: Props) {
  const { list, shown, ranked } = useScoreChange<HTMLOListElement>(totals);
  const best = Math.max(...ranked);
  return (
    <ol ref={list} className={isOver ? 'ranking final' : 'ranking'}>
      {rankPlayers(ranked).map((p) => {
        const isLeader = hasScores && ranked[p] === best;
        return (
          <li key={p} data-player={p} className={isLeader ? 'leader' : undefined}>
            <em>{ranked.filter((s) => s > ranked[p]).length + 1}</em>
            <Avatar player={p} name={names[p]} />
            <span>{names[p]}</span>
            {isLeader && <CrownIcon />}
            <b>{plainScore(shown[p])}</b>
          </li>
        );
      })}
    </ol>
  );
}

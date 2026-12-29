import { Avatar } from '../components/Avatar';
import { Ranking } from '../components/Ranking';
import type { MatchView } from '../game/protocol';
import { points, signed, totals } from '../game/scores';
import { useTallScreen } from '../hooks/useMedia';
import { namesOf } from './texts';

const MOST_ROUNDS = 6;

interface Props {
  match: MatchView;
  onEndGame?: () => void;
}

// On a big screen the scores are always visible beside the table.
export function SideScores({ match, onEndGame }: Props) {
  const { scores } = match;
  const names = namesOf(match);
  // On a low screen, more players leave less space for the rounds.
  const rounds = useTallScreen() ? MOST_ROUNDS : 8 - names.length;
  const last = scores.slice(-rounds).reverse();
  return (
    <aside className="side-scores" aria-label="Scores">
      <h2>Scores</h2>
      <Ranking
        names={names}
        totals={totals(scores, names.length)}
        hasScores={scores.length > 0}
        isOver={false}
      />
      {last.length > 0 && (
        <table>
          <thead>
            <tr>
              <th>Round</th>
              {names.map((name, p) => (
                <th key={p}>
                  <Avatar player={p} name={name} />
                  <span className="visually-hidden">{name}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {last.map(({ round, said, won }) => (
              <tr key={round}>
                <td>{round}</td>
                {said.map((prediction, p) => {
                  const gained = points(prediction, won[p]);
                  return (
                    <td key={p} className={gained > 0 ? 'right' : undefined}>
                      {signed(gained)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {onEndGame && (
        <button type="button" className="link centred" onClick={onEndGame}>
          End game for everyone
        </button>
      )}
    </aside>
  );
}

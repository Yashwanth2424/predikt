import type { MatchView } from '../game/protocol';
import { plural } from '../utils/text';
import { Bidders } from './Bidders';

interface Props {
  match: MatchView;
  isDone: boolean;
}

// The cards that fly to the players are added to .flying in dealing.ts.
export const Deal = ({ match, isDone }: Props) => (
  <section className={isDone ? 'deal done' : 'deal'}>
    <Bidders match={match} isDealing />
    <div>
      <h1>Round {match.round}</h1>
      <p>{plural(match.round, 'card')} each</p>
      <div className="deck" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
    </div>
    <div className="flying" aria-hidden="true" />
  </section>
);

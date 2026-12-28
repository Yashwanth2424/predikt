import { plural } from '../../game/game';

interface Props {
  round: number;
  isDone: boolean;
}

export const Deal = ({ round, isDone }: Props) => (
  <section className={isDone ? 'deal done' : 'deal'}>
    <h1>Round {round}</h1>
    <p>{plural(round, 'card')} each</p>
    <div className="deck" aria-hidden="true">
      <i />
      <i />
      <i />
    </div>
  </section>
);

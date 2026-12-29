import { Avatar } from '../../components/Avatar';
import { Heading, Screen } from '../../components/Layout';
import { scoreProblem, type RoundScore } from '../../game/scores';
import { plural } from '../../utils/text';
import { playerName, range } from '../game';
import { useHelper } from '../useHelper';

interface CounterProps {
  label: string;
  value: number;
  max: number;
  onChange: (by: number) => void;
}

const Counter = ({ label, value, max, onChange }: CounterProps) => (
  <div className="counter">
    <button
      type="button"
      aria-label={`${label}, one less`}
      disabled={value === 0}
      onClick={() => onChange(-1)}
    >
      −
    </button>
    <b>{value}</b>
    <button
      type="button"
      aria-label={`${label}, one more`}
      disabled={value === max}
      onClick={() => onChange(1)}
    >
      +
    </button>
  </div>
);

export function EntryScreen({ entry, isNew }: { entry: RoundScore; isNew: boolean }) {
  const { game, dispatch } = useHelper();
  const { round, said, won } = entry;
  const problem = scoreProblem(entry);
  const change = (field: 'said' | 'won', player: number) => (by: number) =>
    dispatch({ type: 'changeScore', field, player, by });

  return (
    <Screen
      back={{ label: 'Cancel', onClick: () => dispatch({ type: 'closePanel' }) }}
      next={{
        label: 'Save round',
        onClick: () => dispatch({ type: 'saveScore' }),
        disabled: problem !== '',
      }}
    >
      <Heading title={`${isNew ? 'Add' : 'Edit'} round ${round}`}>
        {plural(round, 'trick')} in this round
      </Heading>
      <div className="entry">
        <div className="entry-head">
          <span />
          <span>Predicted</span>
          <span>Won</span>
        </div>
        {range(game.players).map((p) => {
          const name = playerName(game, p);
          return (
            <div key={p} className="entry-row">
              <Avatar player={p} name={name} />
              <span>{name}</span>
              <Counter
                label={`${name} predicted`}
                value={said[p]}
                max={round}
                onChange={change('said', p)}
              />
              <Counter
                label={`${name} won`}
                value={won[p]}
                max={round}
                onChange={change('won', p)}
              />
            </div>
          );
        })}
      </div>
      <p className={problem ? 'check' : 'check correct'} role="status">
        {problem || 'Ready to save'}
      </p>
      {!isNew && (
        <button
          type="button"
          className="link centred"
          onClick={() => dispatch({ type: 'deleteScore' })}
        >
          Delete round
        </button>
      )}
    </Screen>
  );
}

import { Screen } from '../../components/Layout';
import { RoundResult } from '../../components/RoundResult';
import { allNames, isLastRound } from '../game';
import { useHelper } from '../useHelper';

export function ResultScreen() {
  const { game, note, dispatch } = useHelper();
  return (
    <Screen
      back={{ label: 'Undo', onClick: () => dispatch({ type: 'undo' }) }}
      next={{
        label: isLastRound(game) ? 'See the winner' : 'Next round',
        onClick: () => dispatch({ type: 'next' }),
      }}
    >
      <RoundResult names={allNames(game)} scores={game.scores} round={game.round} />
      <p className="note" role="status">
        {note}
      </p>
    </Screen>
  );
}

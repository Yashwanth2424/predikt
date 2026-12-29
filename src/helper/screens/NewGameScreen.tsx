import { Heading, Screen } from '../../components/Layout';
import { plural } from '../../utils/text';
import { useHelper } from '../useHelper';

export function NewGameScreen() {
  const { game, dispatch } = useHelper();
  return (
    <Screen
      back={{ label: 'Keep playing', onClick: () => dispatch({ type: 'closePanel' }) }}
      next={{
        label: 'Start new game',
        onClick: () => dispatch({ type: 'startNewGame' }),
      }}
    >
      <Heading title="Start a new game?">
        {plural(game.scores.length, 'round')} will be deleted. This can't be undone.
      </Heading>
    </Screen>
  );
}

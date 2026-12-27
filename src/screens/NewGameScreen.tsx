import { Heading, Screen } from '../components/Layout';
import { plural } from '../game/game';
import { useApp } from '../hooks/useApp';

export function NewGameScreen() {
  const { game, dispatch } = useApp();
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

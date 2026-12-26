import { LookIcon } from './Icons';
import { furthestStep, STEPS, type Step } from '../game/game';
import { switchLookSmoothly } from '../hooks/switchLook';
import { useApp } from '../hooks/useApp';

const STAGES: { step: Step; label: string }[] = [
  { step: 'players', label: 'Players' },
  { step: 'round', label: 'Round' },
  { step: 'trump', label: 'Trump' },
  { step: 'cards', label: 'Cards' },
  { step: 'starter', label: 'Play' },
];

export function Header() {
  const { game, panel, dispatch } = useApp();
  const reached = STEPS.indexOf(furthestStep(game));
  const currentStage = Math.min(STEPS.indexOf(game.step), STAGES.length - 1);
  const showsScores = panel?.type === 'scores';

  const openStage = (index: number) => {
    const step =
      index === STAGES.length - 1 ? STEPS[Math.max(index, reached)] : STEPS[index];
    dispatch({ type: 'goTo', step });
  };

  return (
    <header>
      <nav aria-label="Steps">
        {!panel &&
          STAGES.map(({ step, label }, i) => (
            <button
              key={step}
              type="button"
              className={
                i === currentStage ? 'current' : i < currentStage ? 'done' : undefined
              }
              aria-current={i === currentStage ? 'step' : undefined}
              aria-label={label}
              disabled={i > reached}
              onClick={() => openStage(i)}
            >
              <i />
            </button>
          ))}
      </nav>
      <button
        type="button"
        className="small-button look-button"
        aria-label={`Change the look to ${game.look === 'blue' ? 'white' : 'blue'}`}
        onClick={() => switchLookSmoothly(() => dispatch({ type: 'switchLook' }))}
      >
        <LookIcon />
      </button>
      <button
        type="button"
        className="small-button"
        onClick={() => dispatch({ type: showsScores ? 'closePanel' : 'openScores' })}
      >
        {showsScores ? 'Close' : 'Scores'}
      </button>
    </header>
  );
}

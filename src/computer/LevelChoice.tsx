import { LEVELS, type Level } from './levels';

const NAMES: Record<Level, string> = { easy: 'Easy', normal: 'Normal', hard: 'Hard' };
interface Props {
  level: Level;
  onChange: (level: Level) => void;
}

export const LevelChoice = ({ level, onChange }: Props) => (
  <div className="length" role="group" aria-label="Level">
    {LEVELS.map((choice) => (
      <button
        key={choice}
        type="button"
        aria-pressed={choice === level}
        onClick={() => onChange(choice)}
      >
        {NAMES[choice]}
      </button>
    ))}
  </div>
);

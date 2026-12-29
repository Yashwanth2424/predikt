import { roundsFor } from '../game/cards';
import { LENGTHS, MIN_PLAYERS } from '../game/protocol';

interface Props {
  length: number | null;
  players: number;
  onChange?: (length: number | null) => void;
}

export function GameLength({ length, players, onChange }: Props) {
  const full = roundsFor(Math.max(MIN_PLAYERS, players));
  const choices = [...LENGTHS.filter((rounds) => rounds < full), full];
  const current = Math.min(length ?? full, full);
  const nameOf = (rounds: number) =>
    rounds === full ? 'Full' : rounds === LENGTHS[0] ? 'Quick' : 'Medium';
  if (!onChange) {
    return (
      <p className="length-text">
        {nameOf(current)} game · {current} rounds
      </p>
    );
  }
  return (
    <div className="length" role="group" aria-label="Game length">
      {choices.map((rounds) => (
        <button
          key={rounds}
          type="button"
          aria-pressed={rounds === current}
          onClick={() => onChange(rounds === full ? null : rounds)}
        >
          <b>{nameOf(rounds)}</b>
          <small>{rounds} rounds</small>
        </button>
      ))}
    </div>
  );
}

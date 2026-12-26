import type { KeyboardEvent } from 'react';
import { Heading, Screen } from '../components/Layout';
import { range } from '../game/game';
import { useApp } from '../hooks/useApp';

const PLAYER_COUNTS = [3, 4, 5, 6];

function focusNextField(event: KeyboardEvent<HTMLInputElement>) {
  if (event.key !== 'Enter') return;
  event.preventDefault();
  const next = event.currentTarget.closest('label')?.nextElementSibling;
  const field = next?.querySelector('input');
  if (field) field.focus();
  else event.currentTarget.blur();
}

export function PlayersScreen() {
  const { game, note, dispatch } = useApp();
  return (
    <Screen next={{ label: 'Next', onClick: () => dispatch({ type: 'next' }) }}>
      <Heading title="Who is playing?">How many people, with you?</Heading>
      <div className="player-counts">
        {PLAYER_COUNTS.map((players) => (
          <button
            key={players}
            type="button"
            className={players === game.players ? 'selected' : undefined}
            aria-label={`${players} players`}
            onClick={() => dispatch({ type: 'setPlayers', players })}
          >
            {players}
          </button>
        ))}
      </div>
      <p>Type their names. Start with the person on your left and go around the table.</p>
      <div className="names">
        {range(game.players - 1).map((i) => (
          <label key={i}>
            <span>{i + 1}</span>
            <input
              value={game.names[i]}
              placeholder={i === 0 ? 'Person on your left' : 'Next person'}
              aria-label={`Name of person ${i + 1}`}
              maxLength={14}
              autoComplete="off"
              autoCapitalize="words"
              enterKeyHint="next"
              onKeyDown={focusNextField}
              onChange={(e) =>
                dispatch({ type: 'setName', player: i + 1, name: e.target.value })
              }
            />
          </label>
        ))}
      </div>
      <button
        type="button"
        className="link centred"
        onClick={() => dispatch({ type: 'switchLook' })}
      >
        Look: {game.look === 'blue' ? 'Blue' : 'White'}
      </button>
      <p className="note" role="status">
        {note}
      </p>
    </Screen>
  );
}

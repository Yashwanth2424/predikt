import type { KeyboardEvent } from 'react';
import { Heading, Screen } from '../../components/Layout';
import { goTo } from '../../hooks/useRoute';
import { range } from '../game';
import { useHelper } from '../useHelper';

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
  const { game, note, dispatch } = useHelper();
  return (
    <Screen
      back={{ label: 'Home', onClick: () => goTo({ page: 'home' }) }}
      next={{ label: 'Next', onClick: () => dispatch({ type: 'next' }) }}
    >
      <Heading title="Who's playing?">Number of players, including you</Heading>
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
      <p>Names, clockwise from your left</p>
      <div className="names">
        {range(game.players - 1).map((i) => (
          <label key={i}>
            <span>{i + 2}</span>
            <input
              value={game.names[i]}
              placeholder={`Player ${i + 2}`}
              aria-label={`Name of player ${i + 2}`}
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
      <p className="note" role="status">
        {note}
      </p>
    </Screen>
  );
}

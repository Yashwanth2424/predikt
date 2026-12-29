import { useState } from 'react';
import type { Level } from '../computer/levels';
import type { MatchView } from '../game/protocol';
import { countGame } from './stats';

export function NewBadges({ match, level }: { match: MatchView; level?: Level }) {
  const [badges] = useState(() => countGame(match, level));
  if (!badges.length) return null;
  return (
    <ul
      className={badges.length > 1 ? 'new-badges several' : 'new-badges'}
      aria-label="New badges"
    >
      {badges.map(({ id, icon, name, how }) => (
        <li key={id}>
          <i aria-hidden="true">{icon}</i>
          <span>
            <small>New badge</small>
            <b>{name}</b>
            {badges.length === 1 && <small>{how}</small>}
          </span>
        </li>
      ))}
    </ul>
  );
}

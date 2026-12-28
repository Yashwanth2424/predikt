import { use } from 'react';
import { PersonIcon } from './Icons';
import { Pictures } from './pictures';

interface Props {
  player: number;
  name: string;
}

export function Initial({ player, name }: Props) {
  const pictures = use(Pictures);
  if (pictures[player]) return <span className="picture">{pictures[player]}</span>;
  return player === 0 && !pictures.length ? (
    <PersonIcon />
  ) : (
    <>{[...name][0]?.toUpperCase()}</>
  );
}

// Reactions of a player show up on an avatar that has a seat.
export const Avatar = ({ player, name, isSeat }: Props & { isSeat?: boolean }) => (
  <i
    className={`avatar player-${player}`}
    data-seat={isSeat ? player : undefined}
    data-bubble={isSeat ? 'over' : undefined}
  >
    <Initial player={player} name={name} />
  </i>
);

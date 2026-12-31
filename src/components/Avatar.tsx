import { use } from 'react';
import { loadProfile } from '../profile/profile';
import { PersonIcon } from './Icons';
import { Pictures } from './pictures';

interface Props {
  player: number;
  name: string;
}

export function Initial({ player, name }: Props) {
  const pictures = use(Pictures);
  if (pictures[player]) return <span className="picture">{pictures[player]}</span>;
  if (player === 0 && !pictures.length) return <PersonIcon />;
  // My name is always shown as "You", but the letter comes from my real name.
  const realName = (name === 'You' && pictures.length && loadProfile().name) || name;
  return <>{[...realName][0]?.toUpperCase()}</>;
}

interface AvatarProps extends Props {
  isSeat?: boolean;
  'aria-hidden'?: boolean;
}

// Reactions of a player show up on an avatar that has a seat.
export const Avatar = ({ player, name, isSeat, ...hidden }: AvatarProps) => (
  <i
    {...hidden}
    className={`avatar player-${player}`}
    data-seat={isSeat ? player : undefined}
    data-bubble={isSeat ? 'over' : undefined}
  >
    <Initial player={player} name={name} />
  </i>
);

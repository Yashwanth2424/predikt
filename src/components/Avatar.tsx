import { PersonIcon } from './Icons';

interface Props {
  player: number;
  name: string;
}

export const Initial = ({ player, name }: Props) =>
  player === 0 ? <PersonIcon /> : <>{[...name][0]?.toUpperCase()}</>;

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

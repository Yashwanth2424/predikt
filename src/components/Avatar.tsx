import { PersonIcon } from './Icons';

interface Props {
  player: number;
  name: string;
}

export const Initial = ({ player, name }: Props) =>
  player === 0 ? <PersonIcon /> : <>{[...name][0]?.toUpperCase()}</>;

export const Avatar = ({ player, name }: Props) => (
  <i className={`avatar player-${player}`}>
    <Initial player={player} name={name} />
  </i>
);

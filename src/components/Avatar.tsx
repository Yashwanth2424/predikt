import { givenName } from '../game/game';
import { useApp } from '../hooks/useApp';
import { PersonIcon } from './Icons';

export function Initial({ player }: { player: number }) {
  const { game } = useApp();
  if (player === 0) return <PersonIcon />;
  const [first] = givenName(game, player);
  return <>{first?.toUpperCase() ?? player + 1}</>;
}

export const Avatar = ({ player }: { player: number }) => (
  <i className={`avatar player-${player}`}>
    <Initial player={player} />
  </i>
);

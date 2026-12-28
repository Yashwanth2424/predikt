import { CrownIcon } from '../../components/Icons';
import { PlayingCard } from '../../components/PlayingCard';
import { Sheet } from '../../components/Sheet';
import type { TrickView } from '../protocol';

interface Props {
  trick: TrickView;
  names: string[];
  onClose: () => void;
}

export const LastTrick = ({ trick, names, onClose }: Props) => (
  <Sheet title="Last trick" onClose={onClose}>
    <ol className="last-trick">
      {trick.table.map(({ player, card }) => (
        <li key={player} className={player === trick.winner ? 'best' : undefined}>
          <PlayingCard card={card} text="name" />
          <span>{names[player]}</span>
          {player === trick.winner && <CrownIcon label="Winner" />}
        </li>
      ))}
    </ol>
  </Sheet>
);

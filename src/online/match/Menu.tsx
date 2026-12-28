import { Sheet } from '../../components/Sheet';
import { switchLookSmoothly } from '../../hooks/switchLook';
import { useApp } from '../../hooks/useApp';
import { useSoundSetting } from '../sounds';

interface Props {
  onHelp: () => void;
  onLeave: () => void;
  onClose: () => void;
}

export function Menu({ onHelp, onLeave, onClose }: Props) {
  const { game, dispatch } = useApp();
  const [hasSound, setHasSound] = useSoundSetting();
  return (
    <Sheet title="Menu" onClose={onClose}>
      <div className="menu">
        <button
          type="button"
          role="switch"
          aria-checked={hasSound}
          onClick={() => setHasSound(!hasSound)}
        >
          Sound <b>{hasSound ? 'On' : 'Off'}</b>
        </button>
        <button
          type="button"
          onClick={() => switchLookSmoothly(() => dispatch({ type: 'switchLook' }))}
        >
          Look <b>{game.look === 'white' ? 'White' : 'Blue'}</b>
        </button>
        <button type="button" onClick={onHelp}>
          How to play
        </button>
        <button type="button" onClick={onLeave}>
          Leave game
        </button>
      </div>
    </Sheet>
  );
}

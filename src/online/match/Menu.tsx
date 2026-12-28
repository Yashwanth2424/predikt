import { Sheet } from '../../components/Sheet';
import { switchLookSmoothly } from '../../hooks/switchLook';
import { useApp } from '../../hooks/useApp';
import { chatSwitch, soundSwitch } from '../settings';
import { play } from '../sounds';

interface Props {
  isAlone: boolean;
  onHelp: () => void;
  onLeave: () => void;
  onClose: () => void;
}

export function Menu({ isAlone, onHelp, onLeave, onClose }: Props) {
  const { game, dispatch } = useApp();
  const hasSound = soundSwitch.use();
  const hasChat = chatSwitch.use();
  return (
    <Sheet title="Menu" onClose={onClose}>
      <div className="menu">
        <button
          type="button"
          role="switch"
          aria-checked={hasSound}
          onClick={() => {
            soundSwitch.set(!hasSound);
            play('shuffle');
          }}
        >
          Sound <b>{hasSound ? 'On' : 'Off'}</b>
        </button>
        {!isAlone && (
          <button
            type="button"
            role="switch"
            aria-checked={hasChat}
            onClick={() => chatSwitch.set(!hasChat)}
          >
            Chat <b>{hasChat ? 'On' : 'Off'}</b>
          </button>
        )}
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

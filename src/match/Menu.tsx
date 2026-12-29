import { Sheet } from '../components/Sheet';
import { useTheme } from '../hooks/useTheme';
import { play } from '../sounds/sounds';
import { chatSwitch, soundSwitch } from '../utils/settings';

interface Props {
  isAlone: boolean;
  onHelp: () => void;
  onLeave: () => void;
  onClose: () => void;
}

export function Menu({ isAlone, onHelp, onLeave, onClose }: Props) {
  const { theme, switchTheme } = useTheme();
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
        <button type="button" onClick={switchTheme}>
          Look <b>{theme === 'light' ? 'Light' : 'Dark'}</b>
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

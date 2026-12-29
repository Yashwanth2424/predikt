import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { Avatar } from '../components/Avatar';
import { ChatIcon } from '../components/Icons';
import { CHAT_LENGTH, type ChatLine } from '../game/protocol';
import { useBubblePlace } from '../match/useBubblePlace';
import { chatSwitch } from '../utils/settings';

const QUICK = [
  'Nice one! 👍',
  'Hurry up! ⏰',
  'Oh no! 🙈',
  'Good luck! 🍀',
  'Thanks! 🙏',
  'Sorry! 😅',
  'One moment',
  'Good game! 🤝',
];
const PAUSE = 700;

function Bubble({ line, player }: { line: ChatLine; player: number }) {
  // My own message comes out of the chat button, so it never covers my card.
  const { box, place } = useBubblePlace(
    player === 0 ? '.chat-button' : `[data-seat="${player}"]:not([data-bubble='after'])`,
    true,
  );
  return (
    <div ref={box} className={`speech player-${player} place-${place}`}>
      <b>{player === 0 ? 'You, to everyone' : line.name}</b>
      {line.text}
    </div>
  );
}

interface BubblesProps {
  lines: ChatLine[];
  playerOf: (id: string) => number;
}

// Only the newest message of each player, so the bubbles never lie on top of each other.
export function Bubbles({ lines, playerOf }: BubblesProps) {
  const newest = lines.filter((line, i) =>
    lines.slice(i + 1).every((later) => later.from !== line.from),
  );
  return (
    <div aria-live="polite">
      {newest.map((line) => (
        <Bubble key={line.id} line={line} player={playerOf(line.from)} />
      ))}
    </div>
  );
}

export function ChatButton({ unread, onOpen }: { unread: number; onOpen: () => void }) {
  if (!chatSwitch.use()) return null;
  return (
    <button
      type="button"
      className="round-button chat-button"
      aria-label={unread ? `Chat, ${unread} new` : 'Chat'}
      onClick={onOpen}
    >
      <ChatIcon />
      {unread > 0 && <b key={unread}>{unread > 9 ? '9+' : unread}</b>}
    </button>
  );
}

// Keeps the window above the keyboard of the phone.
function useKeyboardSpace(dialog: RefObject<HTMLDialogElement | null>) {
  useEffect(() => {
    const view = window.visualViewport;
    if (!view) return;
    const update = () => {
      const hidden = Math.max(0, window.innerHeight - view.height - view.offsetTop);
      dialog.current?.style.setProperty('--keyboard', `${hidden}px`);
      dialog.current?.style.setProperty('--visible', `${view.height}px`);
    };
    update();
    view.addEventListener('resize', update);
    view.addEventListener('scroll', update);
    return () => {
      view.removeEventListener('resize', update);
      view.removeEventListener('scroll', update);
    };
  }, [dialog]);
}

interface WindowProps {
  lines: ChatLine[];
  you: string;
  playerOf: (id: string) => number;
  isMyTurn: boolean;
  onSend: (text: string) => boolean;
  onClose: () => void;
}

export function ChatWindow({
  lines,
  you,
  playerOf,
  isMyTurn,
  onSend,
  onClose,
}: WindowProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const list = useRef<HTMLOListElement>(null);
  const [text, setText] = useState('');
  const [hasFailed, setHasFailed] = useState(false);
  const [isWaiting, setIsWaiting] = useState(false);

  useKeyboardSpace(dialog);
  useLayoutEffect(() => dialog.current?.showModal(), []);
  useLayoutEffect(() => {
    list.current?.scrollTo(0, list.current.scrollHeight);
  }, [lines.length]);
  useEffect(() => {
    if (!isWaiting) return;
    const timer = window.setTimeout(() => setIsWaiting(false), PAUSE);
    return () => window.clearTimeout(timer);
  }, [isWaiting]);

  const send = (message: string) => {
    if (isWaiting || !message.trim()) return false;
    const isSent = onSend(message);
    setHasFailed(!isSent);
    setIsWaiting(isSent);
    return isSent;
  };

  return (
    <dialog
      ref={dialog}
      className="panel-sheet chat"
      aria-label="Chat"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === dialog.current) dialog.current.close();
      }}
    >
      <div>
        <header>
          <div>
            <h2>Chat</h2>
            <p>Everyone in the room can read this</p>
          </div>
          <button
            type="button"
            className={isMyTurn ? 'small-button primary' : 'small-button'}
            onClick={() => dialog.current?.close()}
          >
            {isMyTurn ? 'Your turn!' : 'Close'}
          </button>
        </header>
        <ol ref={list}>
          {lines.length === 0 && <li className="empty">No messages yet</li>}
          {lines.map((line, i) => {
            const isMine = line.from === you;
            const player = playerOf(line.from);
            const isFirst = lines[i - 1]?.from !== line.from;
            return (
              <li key={line.id} className={isMine ? 'mine' : undefined}>
                {isFirst && (
                  <small>
                    {player >= 0 && <Avatar player={player} name={line.name} />}
                    {isMine ? 'You' : line.name}
                  </small>
                )}
                <span>{line.text}</span>
              </li>
            );
          })}
        </ol>
        <div className="quick">
          {QUICK.map((message) => (
            <button
              key={message}
              type="button"
              onClick={() => {
                if (send(message)) dialog.current?.close();
              }}
            >
              {message}
            </button>
          ))}
        </div>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (send(text)) setText('');
          }}
        >
          <input
            className="field"
            value={text}
            maxLength={CHAT_LENGTH}
            placeholder="Message to everyone"
            aria-label="Message"
            autoComplete="off"
            enterKeyHint="send"
            onChange={(event) => setText(event.target.value)}
          />
          <button type="submit" className="primary" disabled={!text.trim() || isWaiting}>
            Send
          </button>
        </form>
        {hasFailed && <p role="alert">Not sent. Check your connection and try again.</p>}
      </div>
    </dialog>
  );
}

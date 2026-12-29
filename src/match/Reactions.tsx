import { useEffect, useRef, useState } from 'react';
import { REACTIONS } from '../game/protocol';
import { useBubblePlace } from './useBubblePlace';

export interface Reaction {
  id: number;
  player: number;
  emoji: number;
}

function Bubble({ reaction, name }: { reaction: Reaction; name: string }) {
  const { player, emoji } = reaction;
  const { box, place } = useBubblePlace(`[data-seat="${player}"]`);
  return (
    <div ref={box} className={`speech reaction player-${player} place-${place}`}>
      <span>{REACTIONS[emoji]}</span>
      <b>{name}</b>
    </div>
  );
}

export const Reactions = ({ list, names }: { list: Reaction[]; names: string[] }) => (
  <div aria-live="polite">
    {list.map((reaction) => (
      <Bubble key={reaction.id} reaction={reaction} name={names[reaction.player]} />
    ))}
  </div>
);

const CHOSEN_TIME = 260;
const SENT_TIME = 1500;

export function ReactButton({ onReact }: { onReact: (emoji: number) => boolean }) {
  const [isOpen, setIsOpen] = useState(false);
  const [chosen, setChosen] = useState<number | null>(null);
  const [wasSent, setWasSent] = useState(true);
  const box = useRef<HTMLDivElement>(null);
  const isClosed = !isOpen;

  // Not done with blur, because Safari would close the row before the tap counts.
  useEffect(() => {
    if (isClosed) return;
    const close = (event: PointerEvent) => {
      if (!box.current?.contains(event.target as Node)) setIsOpen(false);
    };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [isClosed]);

  useEffect(() => {
    if (chosen === null) return;
    const closing = window.setTimeout(() => setIsOpen(false), CHOSEN_TIME);
    const done = window.setTimeout(() => setChosen(null), SENT_TIME);
    return () => {
      window.clearTimeout(closing);
      window.clearTimeout(done);
    };
  }, [chosen]);

  const choose = (emoji: number) => {
    if (chosen !== null) return;
    setWasSent(onReact(emoji));
    setChosen(emoji);
  };

  const look = chosen === null || isOpen ? '' : wasSent ? ' sent' : ' failed';
  return (
    <div className="react" ref={box}>
      {isOpen && (
        <div className={chosen === null ? 'react-list' : 'react-list choosing'}>
          {REACTIONS.map((emoji, i) => (
            <button
              key={emoji}
              type="button"
              className={chosen === i ? 'chosen' : undefined}
              aria-label={`Send ${emoji}`}
              onClick={() => choose(i)}
            >
              {emoji}
            </button>
          ))}
        </div>
      )}
      <button
        type="button"
        className={`round-button${look}`}
        aria-label="React"
        aria-expanded={isOpen}
        disabled={chosen !== null}
        onClick={() => setIsOpen(!isOpen)}
      >
        {look ? REACTIONS[chosen!] : '😀'}
      </button>
      {look && (
        <small className="react-note" role="status">
          {wasSent && <span>{REACTIONS[chosen!]}</span>}
          {wasSent ? 'Sent' : 'Not sent'}
        </small>
      )}
    </div>
  );
}

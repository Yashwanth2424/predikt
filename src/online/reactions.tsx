import { useLayoutEffect, useRef, useState } from 'react';
import { REACTIONS } from './protocol';

export interface Reaction {
  id: number;
  player: number;
  emoji: number;
}

const EDGE = 34;

function Bubble({ reaction, name }: { reaction: Reaction; name: string }) {
  const { player, emoji } = reaction;
  const bubble = useRef<HTMLDivElement>(null);
  const [hasSeat, setHasSeat] = useState(true);

  useLayoutEffect(() => {
    const seat = document.querySelector(`[data-seat="${player}"]`);
    if (!seat || !bubble.current) {
      setHasSeat(false);
      return;
    }
    const box = seat.getBoundingClientRect();
    const x = Math.min(innerWidth - EDGE, Math.max(EDGE, box.x + box.width / 2));
    bubble.current.style.left = `${x}px`;
    bubble.current.style.top = `${box.y + Math.min(box.height, 48) / 2}px`;
  }, [player]);

  return (
    <div ref={bubble} className={hasSeat ? 'reaction' : 'reaction no-seat'}>
      <span>{REACTIONS[emoji]}</span>
      <small>{name}</small>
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

export function ReactButton({ onReact }: { onReact: (emoji: number) => void }) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <div
      className="react"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setIsOpen(false);
      }}
    >
      {isOpen && (
        <div className="react-list">
          {REACTIONS.map((emoji, i) => (
            <button
              key={emoji}
              type="button"
              aria-label={`Send ${emoji}`}
              onClick={() => {
                onReact(i);
                setIsOpen(false);
              }}
            >
              {emoji}
            </button>
          ))}
        </div>
      )}
      <button
        type="button"
        className="round-button"
        aria-label="React"
        aria-expanded={isOpen}
        onClick={(event) => {
          // Safari doesn't focus a tapped button, but closing depends on it.
          event.currentTarget.focus();
          setIsOpen(!isOpen);
        }}
      >
        😀
      </button>
    </div>
  );
}

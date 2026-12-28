import type { CSSProperties } from 'react';
import { Sheet } from '../components/Sheet';
import { COLOURS, PICTURES, ROBOT_PICTURE, type Look } from './protocol';

interface Props {
  look: Look;
  name: string;
  taken: number[];
  onChange: (look: Look) => void;
  onClose: () => void;
}

export function LookEditor({ look, name, taken, onChange, onClose }: Props) {
  const letter = [...name][0]?.toUpperCase();
  return (
    <Sheet title="Your picture" onClose={onClose}>
      <div
        className="look-editor"
        style={{ '--k': COLOURS[look.colour] } as CSSProperties}
      >
        <div role="group" aria-label="Picture">
          {PICTURES.slice(0, ROBOT_PICTURE).map((picture, i) => (
            <button
              key={i}
              type="button"
              aria-label={picture || `Letter ${letter}`}
              aria-pressed={i === look.picture}
              onClick={() => onChange({ ...look, picture: i })}
            >
              {picture || letter}
            </button>
          ))}
        </div>
        <h3>Colour</h3>
        <div role="group" aria-label="Colour" className="colours">
          {COLOURS.map((colour, i) => (
            <button
              key={colour}
              type="button"
              aria-label={`Colour ${i + 1}${taken.includes(i) ? ', taken' : ''}`}
              aria-pressed={i === look.colour}
              disabled={taken.includes(i)}
              style={{ '--k': colour } as CSSProperties}
              onClick={() => onChange({ ...look, colour: i })}
            />
          ))}
        </div>
        {taken.length > 0 && <p>Colours of other players are not available.</p>}
      </div>
    </Sheet>
  );
}

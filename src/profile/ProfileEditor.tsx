import type { CSSProperties } from 'react';
import {
  COLOURS,
  NAME_LENGTH,
  PICTURES,
  ROBOT_PICTURE,
  type Look,
} from '../game/protocol';
import { Sheet } from '../components/Sheet';

interface Props {
  look: Look;
  name: string;
  taken: number[];
  onLook: (look: Look) => void;
  // The name can't change while someone sits in a room.
  onName?: (name: string) => void;
  onClose: () => void;
}

export function ProfileEditor({ look, name, taken, onLook, onName, onClose }: Props) {
  const letter = [...(name || 'You')][0].toUpperCase();
  return (
    <Sheet title="Your profile" onClose={onClose}>
      <div
        className="look-editor"
        style={{ '--k': COLOURS[look.colour] } as CSSProperties}
      >
        {onName && (
          <label>
            Name
            <input
              className="field"
              defaultValue={name}
              maxLength={NAME_LENGTH}
              autoComplete="off"
              autoCapitalize="words"
              enterKeyHint="done"
              onKeyDown={(event) => event.key === 'Enter' && event.currentTarget.blur()}
              onChange={(event) => onName(event.target.value.trim())}
            />
          </label>
        )}
        <h3>Picture</h3>
        <div role="group" aria-label="Picture">
          {PICTURES.slice(0, ROBOT_PICTURE).map((picture, i) => (
            <button
              key={i}
              type="button"
              aria-label={picture || `Letter ${letter}`}
              aria-pressed={i === look.picture}
              onClick={() => onLook({ ...look, picture: i })}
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
              onClick={() => onLook({ ...look, colour: i })}
            />
          ))}
        </div>
        {taken.length > 0 && <p>Colours of other players are not available.</p>}
      </div>
    </Sheet>
  );
}

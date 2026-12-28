import type { CSSProperties, ReactNode } from 'react';
import { Pictures } from '../components/pictures';
import { COLOURS, PICTURES, type Look } from './protocol';

// Gives every circle, bubble and bar inside the colour and the picture of its player.
export function Looks({ looks, children }: { looks: Look[]; children: ReactNode }) {
  const colours = looks.map(({ colour }, i) => [`--c${i}`, COLOURS[colour]]);
  return (
    <Pictures value={looks.map(({ picture }) => PICTURES[picture])}>
      <div className="looks" style={Object.fromEntries(colours) as CSSProperties}>
        {children}
      </div>
    </Pictures>
  );
}

import type { CSSProperties } from 'react';

const COLOURS = ['#ffd35c', '#ff8d78', '#46d8c3', '#b9a0ff', '#ff97c6', '#9bdc5c'];
const PIECES = Array.from({ length: 48 }, (_, i) => ({
  '--x': `${(i * 37) % 100}%`,
  '--drift': `${((i * 53) % 120) - 60}px`,
  '--spin': `${360 + ((i * 97) % 540)}deg`,
  '--wait': `${(i * 71) % 900}ms`,
  '--time': `${2200 + ((i * 131) % 1400)}ms`,
  background: COLOURS[i % COLOURS.length],
}));

export const Confetti = () => (
  <div className="confetti" aria-hidden="true">
    {PIECES.map((style, i) => (
      <i key={i} style={style as CSSProperties} />
    ))}
  </div>
);

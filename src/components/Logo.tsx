import { CROWN, EYE, HOLE, NAME, NAME_DOT, STAR } from '../art/logo';

export const Mark = () => (
  <svg className="mark" viewBox="0 0 100 94" aria-hidden="true">
    <path className="mark-crown" d={CROWN} />
    <g className="mark-eye">
      <path d={EYE} />
      <path className="hole" d={HOLE} />
      <path className="star" d={STAR} />
    </g>
  </svg>
);

export const Wordmark = () => (
  <svg className="wordmark" viewBox="2 -8 466 92" role="img" aria-label="Predikt">
    <path d={NAME} />
    <path className="dot" d={NAME_DOT} />
  </svg>
);

export const TopLogo = () => (
  <div className="top-logo">
    <Mark />
    <Wordmark />
  </div>
);

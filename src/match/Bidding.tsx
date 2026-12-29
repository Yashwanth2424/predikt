import { useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { SUIT_NAMES, SUITS } from '../game/cards';
import type { MatchView, Move } from '../game/protocol';
import { useKeys } from '../hooks/useKeys';
import { biddingOrder, Bidders } from './Bidders';
import { Clock } from './Clock';
import { predictedText, statusText } from './texts';

const THREE_ROWS = 18;
// Two number keys within this time make one number, like 1 and 2 for 12.
const TYPING_TIME = 1000;

interface Props {
  match: MatchView;
  endsAt: number | null;
  isCompact: boolean;
  chatButton: ReactNode;
  reactButton: ReactNode;
  onMove: (move: Move) => void;
}

const ChooseTrump = ({ onMove }: Pick<Props, 'onMove'>) => (
  <div className="tray tray-colours choose-trump">
    {SUITS.map((suit) => (
      <button
        key={suit}
        type="button"
        className={`card card-${suit}`}
        onClick={() => onMove({ type: 'chooseTrump', suit })}
      >
        {SUIT_NAMES[suit]}
      </button>
    ))}
  </div>
);

// Nothing is chosen at the start, so nobody predicts 0 by accident.
function Predict({ match, onMove }: Pick<Props, 'match' | 'onMove'>) {
  const [tricks, setTricks] = useState<number | null>(null);
  const typed = useRef({ text: '', at: 0 });
  const { forbidden, round } = match;

  const choose = (n: number) => n >= 0 && n <= round && n !== forbidden && setTricks(n);

  useKeys((key) => {
    if (key === 'Enter' && tricks !== null) {
      onMove({ type: 'predict', tricks });
      return true;
    }
    if (key === 'ArrowLeft' || key === 'ArrowRight') {
      const step = key === 'ArrowRight' ? 1 : -1;
      const next = tricks === null ? (step > 0 ? 0 : round) : tricks + step;
      choose(next === forbidden ? next + step : next);
      return true;
    }
    if (!/^\d$/.test(key)) return false;
    const { text, at } = typed.current;
    const now = performance.now();
    const both = now - at < TYPING_TIME ? text + key : key;
    const number = Number(both) <= round ? both : key;
    typed.current = { text: number, at: now };
    choose(Number(number));
    return true;
  });
  return (
    <div className="predict">
      <div className="picks" role="group" aria-label="Your prediction">
        {Array.from({ length: round + 1 }, (_, n) => (
          <button
            key={n}
            type="button"
            aria-pressed={n === tricks}
            aria-label={n === forbidden ? `${n}, not allowed` : String(n)}
            disabled={n === forbidden}
            onClick={(event) => {
              setTricks(n);
              event.currentTarget.scrollIntoView({
                behavior: 'smooth',
                block: 'nearest',
                inline: 'center',
              });
            }}
          >
            {n}
          </button>
        ))}
      </div>
      <button
        type="button"
        className="primary"
        disabled={tricks === null}
        onClick={() => tricks !== null && onMove({ type: 'predict', tricks })}
      >
        {tricks === null ? 'Choose a number' : `Predict ${tricks}`}
      </button>
    </div>
  );
}

// One small box for every trick of the round, filled with the colours of the players.
function Meter({ match, order }: { match: MatchView; order: number[] }) {
  const { predictions, round } = match;
  const owners = order.flatMap((p) => Array<number>(predictions[p] ?? 0).fill(p));
  return (
    <div className="meter">
      <p>{predictedText(match)}</p>
      <div aria-hidden="true">
        {Array.from({ length: round }, (_, i) => (
          <i key={i} className={i < owners.length ? `player-${owners[i]}` : undefined} />
        ))}
      </div>
    </div>
  );
}

function Waiting({ match, order }: { match: MatchView; order: number[] }) {
  const said = match.predictions[0];
  if (said !== null) {
    return (
      <p className="predict-wait">
        You predicted <strong>{said}</strong>
      </p>
    );
  }
  const before = order.indexOf(0) - order.indexOf(match.turn);
  const isNext = match.phase === 'predict' && before === 1;
  return (
    <p className="predict-wait">
      {isNext ? 'You are next' : 'Look at your cards and make a plan'}
    </p>
  );
}

export function Bidding({
  match,
  endsAt,
  isCompact,
  chatButton,
  reactButton,
  onMove,
}: Props) {
  const { turn, phase, round } = match;
  const isMyTurn = turn === 0;
  const order = biddingOrder(match);
  const size =
    round > THREE_ROWS ? 'compact tight' : isCompact || round > 15 ? 'compact' : '';
  const columns = round < 6 ? round + 1 : round < 10 ? 5 : round < 14 ? 7 : 8;
  const grid = { '--columns': columns, '--rows': Math.ceil((round + 1) / columns) };
  return (
    <section className={`bidding ${size}`} style={grid as CSSProperties}>
      <Bidders match={match} />
      <div>
        <h1 className={isMyTurn ? 'question my-turn' : 'question'}>
          <span role="status">{statusText(match)}</span>
        </h1>
        {endsAt !== null && <Clock key={endsAt} endsAt={endsAt} total={match.turnTime} />}
      </div>
      {!isMyTurn && <Waiting match={match} order={order} />}
      {isMyTurn && phase === 'predict' && <Predict match={match} onMove={onMove} />}
      {isMyTurn && phase === 'trump' && <ChooseTrump onMove={onMove} />}
      <div className="toolbar">
        {chatButton}
        <Meter match={match} order={order} />
        {reactButton}
      </div>
    </section>
  );
}

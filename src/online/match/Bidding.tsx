import { useState, type ReactNode } from 'react';
import { Avatar } from '../../components/Avatar';
import { SUIT_NAMES, SUITS } from '../../game/cards';
import type { MatchView, Move } from '../protocol';
import { Clock } from './Clock';
import { namesOf, predictedText, statusText } from './texts';

const THREE_ROWS = 18;

interface Props {
  match: MatchView;
  endsAt: number | null;
  isCompact: boolean;
  chatButton: ReactNode;
  reactButton: ReactNode;
  onMove: (move: Move) => void;
}

function Bidder({ match, player }: { match: MatchView; player: number }) {
  const { players, predictions, dealer, turn } = match;
  const said = predictions[player];
  const isTurn = player === turn;
  const name = namesOf(match)[player];
  const className = [
    `player-${player}`,
    isTurn && 'current',
    players[player].status !== 'here' && 'away',
  ];
  return (
    <li className={className.filter(Boolean).join(' ')}>
      <div>
        <Avatar player={player} name={name} isSeat />
        {player === dealer && <em>Dealer</em>}
      </div>
      <b>{name}</b>
      {said !== null ? (
        <strong>{said}</strong>
      ) : isTurn ? (
        <span className="thinking" role="img" aria-label="Thinking">
          <i />
          <i />
          <i />
        </span>
      ) : (
        <span aria-label="Not yet">–</span>
      )}
    </li>
  );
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

function Predict({ match, onMove }: Pick<Props, 'match' | 'onMove'>) {
  const [tricks, setTricks] = useState(0);
  const { forbidden, round } = match;
  return (
    <div className="predict">
      <button
        type="button"
        aria-label="One trick less"
        disabled={tricks === 0}
        onClick={() => setTricks(tricks - 1)}
      >
        −
      </button>
      <strong aria-live="polite">{tricks}</strong>
      <button
        type="button"
        aria-label="One trick more"
        disabled={tricks === round}
        onClick={() => setTricks(tricks + 1)}
      >
        +
      </button>
      <button
        type="button"
        className="primary"
        disabled={tricks === forbidden}
        onClick={() => onMove({ type: 'predict', tricks })}
      >
        {tricks === forbidden ? `${tricks} not allowed` : `Predict ${tricks}`}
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
  const { players, dealer, turn, phase, round } = match;
  const isMyTurn = turn === 0;
  const order = players.map((_, i) => (dealer + 1 + i) % players.length);
  const size = round > THREE_ROWS ? 'compact tight' : isCompact ? 'compact' : '';
  return (
    <section className={`bidding ${size}`}>
      <ol className="bidders">
        {order.map((p) => (
          <Bidder key={p} match={match} player={p} />
        ))}
      </ol>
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

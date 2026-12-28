import { useState, type ReactNode } from 'react';
import { Avatar } from '../../components/Avatar';
import { SUIT_NAMES, SUITS } from '../../game/cards';
import type { MatchView, Move } from '../protocol';
import { Clock } from './Clock';
import { namesOf, statusText } from './texts';

interface Props {
  match: MatchView;
  endsAt: number | null;
  isCompact: boolean;
  reactButton: ReactNode;
  onMove: (move: Move) => void;
}

function Bidder({ match, player }: { match: MatchView; player: number }) {
  const { players, predictions, dealer, turn } = match;
  const said = predictions[player];
  const isTurn = player === turn;
  const name = namesOf(match)[player];
  const className = [isTurn && 'current', players[player].status !== 'here' && 'away'];
  return (
    <li className={className.filter(Boolean).join(' ')}>
      <div data-seat={player}>
        <Avatar player={player} name={name} />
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

export function Bidding({ match, endsAt, isCompact, reactButton, onMove }: Props) {
  const { players, dealer, turn, phase } = match;
  const isMyTurn = turn === 0;
  const order = players.map((_, i) => (dealer + 1 + i) % players.length);
  return (
    <section className={isCompact ? 'bidding compact' : 'bidding'}>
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
      {!isMyTurn && <div className="react-wait">{reactButton}</div>}
      {isMyTurn && phase === 'predict' && <Predict match={match} onMove={onMove} />}
      {isMyTurn && phase === 'trump' && <ChooseTrump onMove={onMove} />}
    </section>
  );
}

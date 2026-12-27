import { useState } from 'react';
import { Fan } from '../../components/Fan';
import { CrownIcon } from '../../components/Icons';
import { PlayingCard } from '../../components/PlayingCard';
import { SUIT_NAMES, SUITS } from '../../game/cards';
import type { MatchView, Move } from '../protocol';
import { Board } from './Board';
import { Clock } from './Clock';
import { statusText } from './texts';

const TWO_ROWS = 9;

interface Props {
  match: MatchView;
  endsAt: number | null;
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
        Predict {tricks}
      </button>
    </div>
  );
}

export function TableScreen({ match, endsAt, onMove }: Props) {
  const { phase, turn, winner, hand, playable } = match;
  const isMyTurn = turn === 0;
  const canPlay = phase === 'play' && isMyTurn;
  const isBidding = phase === 'trump' || phase === 'predict';
  const hasClock = endsAt !== null && (isBidding || phase === 'play');

  return (
    <main className="play-screen table-screen">
      <Board match={match} />
      <h1
        key={winner === null ? 'turn' : 'won'}
        className={`question ${winner !== null ? 'trick-won' : isMyTurn ? 'my-turn' : ''}`}
      >
        {winner !== null && <CrownIcon label="" />}
        <span role="status">{statusText(match)}</span>
      </h1>
      {hasClock ? (
        <Clock key={endsAt} endsAt={endsAt} total={match.turnTime} />
      ) : (
        <div className="clock" />
      )}
      {isMyTurn && phase === 'predict' && <Predict match={match} onMove={onMove} />}
      {isMyTurn && phase === 'trump' && <ChooseTrump onMove={onMove} />}
      <Fan
        cards={hand}
        small={hand.length > TWO_ROWS || (isMyTurn && phase === 'trump')}
        renderCard={(card) => (
          <PlayingCard
            card={card}
            state={canPlay && !playable.includes(card) ? 'blocked' : undefined}
            onClick={canPlay ? () => onMove({ type: 'play', card }) : undefined}
          />
        )}
      />
    </main>
  );
}

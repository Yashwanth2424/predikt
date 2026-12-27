import { useState } from 'react';
import { Fan } from '../../components/Fan';
import { SuitIcon } from '../../components/Icons';
import { PlayingCard } from '../../components/PlayingCard';
import { Table } from '../../components/Table';
import { SUIT_NAMES, SUITS } from '../../game/cards';
import { sum } from '../../game/scores';
import type { MatchView, Move } from '../protocol';
import { Clock } from './Clock';
import { namesOf, statusText } from './texts';

const TWO_ROWS = 9;

interface Props {
  match: MatchView;
  endsAt: number | null;
  onMove: (move: Move) => void;
}

function Trump({ match: { trump, phase } }: { match: MatchView }) {
  if (phase === 'trump') return <span>No trump yet</span>;
  if (!trump) return <span>No trump</span>;
  return (
    <span>
      <i>
        <SuitIcon suit={trump} />
      </i>
      {SUIT_NAMES[trump]} trump
    </span>
  );
}

function TableCentre({ match }: { match: MatchView }) {
  const { phase, predictions, round, turnedUp, wins } = match;
  if (phase === 'trump' || phase === 'predict') {
    return (
      <div className="bidding">
        {turnedUp && <PlayingCard card={turnedUp} text="name" />}
        <div>
          <strong>
            {sum(predictions.map((p) => p ?? 0))} / {round}
          </strong>
          predicted
        </div>
        <Trump match={match} />
      </div>
    );
  }
  return (
    <>
      <strong>
        {wins[0]} / {predictions[0]}
      </strong>
      tricks won
      <Trump match={match} />
    </>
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
        Say {tricks}
      </button>
    </div>
  );
}

export function TableScreen({ match, endsAt, onMove }: Props) {
  const { phase, turn, table, winner, predictions, wins, hand, playable } = match;
  const isMyTurn = turn === 0;
  const canPlay = phase === 'play' && isMyTurn;
  const isBidding = phase === 'trump' || phase === 'predict';
  const hasClock = endsAt !== null && (isBidding || phase === 'play');

  return (
    <main className="play-screen table-screen">
      <Table
        names={namesOf(match)}
        dealer={match.dealer}
        current={isBidding || phase === 'play' ? turn : null}
        winner={winner ?? undefined}
        slot={(p) => {
          if (isBidding) {
            const said = predictions[p];
            return said === null ? null : <i className="slot said">{said}</i>;
          }
          const played = table.find((c) => c.player === p);
          if (!played) return null;
          const look = p === winner ? 'winner' : 'beaten';
          return (
            <PlayingCard
              key={played.index}
              card={played.card}
              text="name"
              state={winner === null ? undefined : look}
              motionId={`table-${match.round}-${played.index}`}
            />
          );
        }}
        tally={(p) => (p === 0 || isBidding ? null : `${wins[p]}/${predictions[p]}`)}
      >
        <TableCentre match={match} />
      </Table>
      <h1 className={isMyTurn ? 'question my-turn' : 'question'} role="status">
        {phase === 'result' ? '' : statusText(match)}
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

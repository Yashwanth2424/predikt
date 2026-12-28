import { Fan } from '../../components/Fan';
import { CrownIcon } from '../../components/Icons';
import { PlayingCard } from '../../components/PlayingCard';
import type { MatchView, Move } from '../protocol';
import { Bidding } from './Bidding';
import { Board } from './Board';
import { Clock } from './Clock';
import { Deal } from './Deal';
import { isBidding, statusText } from './texts';

const TWO_ROWS = 9;

interface Props {
  match: MatchView;
  endsAt: number | null;
  isDealing: boolean;
  showsTrump: boolean;
  onMove: (move: Move) => void;
}

function Playing({ match, endsAt }: Pick<Props, 'match' | 'endsAt'>) {
  const { phase, turn, winner } = match;
  const look = winner !== null ? 'trick-won' : turn === 0 ? 'my-turn' : '';
  return (
    <section className="playing">
      <Board match={match} />
      <h1 key={winner === null ? 'turn' : 'won'} className={`question ${look}`}>
        {winner !== null && <CrownIcon label="" />}
        <span role="status">{statusText(match)}</span>
      </h1>
      {endsAt !== null && phase === 'play' ? (
        <Clock key={endsAt} endsAt={endsAt} total={match.turnTime} />
      ) : (
        <div className="clock" />
      )}
    </section>
  );
}

export function TableScreen({ match, endsAt, isDealing, showsTrump, onMove }: Props) {
  const { phase, turn, hand, playable, round } = match;
  const canPlay = phase === 'play' && turn === 0;
  const isLong = hand.length > TWO_ROWS;

  return (
    <main className="play-screen table-screen">
      {isDealing ? (
        <Deal round={round} isDone={showsTrump} />
      ) : isBidding(match) ? (
        <Bidding match={match} endsAt={endsAt} isCompact={isLong} onMove={onMove} />
      ) : (
        <Playing match={match} endsAt={endsAt} />
      )}
      <Fan
        cards={hand}
        small={isLong}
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

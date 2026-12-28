import { Fan } from '../../components/Fan';
import { CardsIcon, CrownIcon } from '../../components/Icons';
import { PlayingCard } from '../../components/PlayingCard';
import { useTallScreen } from '../../hooks/useTallScreen';
import type { ReactNode } from 'react';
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
  chatButton: ReactNode;
  reactButton: ReactNode;
  onLastTrick: () => void;
  onMove: (move: Move) => void;
}

type PlayingProps = Pick<
  Props,
  'match' | 'endsAt' | 'chatButton' | 'reactButton' | 'onLastTrick'
>;

function Playing({ match, endsAt, chatButton, reactButton, onLastTrick }: PlayingProps) {
  const { phase, turn, winner } = match;
  const look = winner !== null ? 'trick-won' : turn === 0 ? 'my-turn' : '';
  return (
    <section className="playing">
      <div className="board-area">
        <Board match={match} />
        <div className="corners">
          <div>
            {chatButton}
            {match.lastTrick && (
              <button
                type="button"
                className="round-button"
                aria-label="Last trick"
                onClick={onLastTrick}
              >
                <CardsIcon />
              </button>
            )}
          </div>
          {reactButton}
        </div>
      </div>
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

export function TableScreen({ isDealing, showsTrump, onMove, ...rest }: Props) {
  const { match, endsAt, chatButton, reactButton } = rest;
  const { phase, turn, hand, playable, round } = match;
  const canPlay = phase === 'play' && turn === 0;
  const isTall = useTallScreen();
  const isLong = hand.length > TWO_ROWS;

  return (
    <main className="play-screen table-screen">
      {isDealing ? (
        <Deal round={round} isDone={showsTrump} />
      ) : isBidding(match) ? (
        <Bidding
          match={match}
          endsAt={endsAt}
          isCompact={isLong && !isTall}
          chatButton={chatButton}
          reactButton={reactButton}
          onMove={onMove}
        />
      ) : (
        <Playing {...rest} />
      )}
      <Fan
        cards={hand}
        small={isLong}
        tall={isTall}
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

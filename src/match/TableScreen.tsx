import type { ReactNode } from 'react';
import { Fan } from '../components/Fan';
import { CardsIcon, CrownIcon } from '../components/Icons';
import { PlayingCard } from '../components/PlayingCard';
import { cardName } from '../game/cards';
import type { MatchView, Move } from '../game/protocol';
import { useBigScreen, useTallScreen } from '../hooks/useMedia';
import { Bidding } from './Bidding';
import { Board } from './Board';
import { Clock } from './Clock';
import { Deal } from './Deal';
import { isBidding, statusText } from './texts';
import { useLiftedCard } from './useLiftedCard';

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
> & {
  lifted: ReturnType<typeof useLiftedCard>['lifted'];
};

function Playing({
  match,
  endsAt,
  lifted,
  chatButton,
  reactButton,
  onLastTrick,
}: PlayingProps) {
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
        <span role="status">
          {!lifted
            ? statusText(match)
            : lifted.byKey
              ? `Press Enter to play ${cardName(lifted.card)}`
              : `Tap ${cardName(lifted.card)} again to play`}
        </span>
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
  const { hand, playable } = match;
  const { lifted, tap } = useLiftedCard(match, (card) => onMove({ type: 'play', card }));
  const isTall = useTallScreen();
  const isBig = useBigScreen();
  const isLong = hand.length > TWO_ROWS;

  return (
    <main className="play-screen table-screen">
      {isDealing ? (
        <Deal match={match} isDone={showsTrump} />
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
        <Playing {...rest} lifted={lifted} />
      )}
      <Fan
        cards={hand}
        small={isLong}
        tall={isTall}
        wide={isBig}
        lifted={lifted?.id}
        renderCard={(card, id) => (
          <PlayingCard
            card={card}
            state={tap && !playable.includes(card) ? 'blocked' : undefined}
            onClick={tap ? () => tap(card, id) : undefined}
          />
        )}
      />
    </main>
  );
}

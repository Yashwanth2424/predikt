import type { CSSProperties } from 'react';
import { Avatar } from '../../components/Avatar';
import { CrownIcon, SuitIcon } from '../../components/Icons';
import { PlayingCard } from '../../components/PlayingCard';
import { SUIT_NAMES } from '../../game/cards';
import type { MatchView } from '../protocol';
import { namesOf } from './texts';

const isBidding = ({ phase }: MatchView) => phase === 'trump' || phase === 'predict';

function Spot({ match, player }: { match: MatchView; player: number }) {
  const { predictions, table, winner, round } = match;
  const said = predictions[player];
  if (isBidding(match)) {
    return said === null ? (
      <i className="spot" />
    ) : (
      <i className="spot said">
        {said}
        <small>predicted</small>
      </i>
    );
  }
  const played = table.find((card) => card.player === player);
  if (!played) return <i className="spot" />;
  const look = player === winner ? 'winner' : 'beaten';
  return (
    <PlayingCard
      key={played.index}
      card={played.card}
      text="name"
      state={winner === null ? undefined : look}
      motionId={`table-${round}-${played.index}`}
    />
  );
}

interface PlaceProps {
  match: MatchView;
  player: number;
  side: Side | 'me';
  style?: CSSProperties;
}

function Place({ match, player, side, style }: PlaceProps) {
  const { players, turn, winner, dealer, wins, predictions, phase } = match;
  const name = namesOf(match)[player];
  const isWinner = player === winner;
  const isTurn = player === turn && (isBidding(match) || phase === 'play');
  const isAway = players[player].status !== 'here';
  const className = [
    'place',
    side,
    `player-${player}`,
    isTurn && 'current',
    isWinner && 'won',
    isAway && 'away',
  ];
  return (
    <div className={className.filter(Boolean).join(' ')} style={style}>
      <div className="person">
        {isWinner && <span className="rays" aria-hidden="true" />}
        {isWinner && <CrownIcon label="Trick winner" />}
        <Avatar player={player} name={name} />
        {player === dealer && <em>Dealer</em>}
        <b>
          <span>{name}</span>
          {!isBidding(match) && (
            <u>
              {wins[player]}/{predictions[player]}
            </u>
          )}
        </b>
      </div>
      <div className="played">
        <Spot match={match} player={player} />
      </div>
    </div>
  );
}

function TrumpCard({ match: { turnedUp, trump, phase } }: { match: MatchView }) {
  return (
    <div className="trump">
      {turnedUp ? <PlayingCard card={turnedUp} text="name" /> : <i className="spot" />}
      <span className="trump-name">
        {trump && <SuitIcon suit={trump} />}
        {trump && <span className="visually-hidden">{SUIT_NAMES[trump]}</span>}
        {trump ? 'Trump' : phase === 'trump' ? 'Trump open' : 'No trump'}
      </span>
    </div>
  );
}

type Side = 'left' | 'top' | 'right';

// Clockwise from my left, with the height on the oval in percent.
const SEATS: Record<number, [Side, number][]> = {
  3: [
    ['left', 42],
    ['right', 42],
  ],
  4: [
    ['left', 50],
    ['top', 0],
    ['right', 50],
  ],
  5: [
    ['left', 70],
    ['left', 28],
    ['right', 28],
    ['right', 70],
  ],
  6: [
    ['left', 71],
    ['left', 30],
    ['top', 0],
    ['right', 30],
    ['right', 71],
  ],
};

// How far the oval has curved away from its widest point, from 0 to 1.
const curveAt = (height: number) => 1 - Math.sqrt(1 - ((height - 50) / 50) ** 2);

export function Board({ match }: { match: MatchView }) {
  const seats = SEATS[match.players.length];
  const hasTop = seats.some(([side]) => side === 'top');
  return (
    <div className={hasTop ? 'board has-top' : 'board'} data-players={seats.length + 1}>
      {seats.map(([side, height], i) => (
        <Place
          key={i}
          match={match}
          player={i + 1}
          side={side}
          style={{ '--y': `${height}%`, '--curve': curveAt(height) } as CSSProperties}
        />
      ))}
      <TrumpCard match={match} />
      <Place match={match} player={0} side="me" />
    </div>
  );
}

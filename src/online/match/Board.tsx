import type { CSSProperties } from 'react';
import { Avatar } from '../../components/Avatar';
import { CrownIcon } from '../../components/Icons';
import { PlayingCard } from '../../components/PlayingCard';
import type { MatchView } from '../protocol';
import { namesOf } from './texts';

function Spot({ match, player }: { match: MatchView; player: number }) {
  const { table, winner, round } = match;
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
  const isTurn = player === turn && phase === 'play';
  const isAway = players[player].status !== 'here';
  const missing = (predictions[player] ?? 0) - wins[player];
  const tally = missing === 0 ? 'exact' : missing < 0 ? 'over' : undefined;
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
      <div className="person" data-seat={player}>
        {isWinner && <span className="rays" aria-hidden="true" />}
        {isWinner && <CrownIcon label="Trick winner" />}
        <Avatar player={player} name={name} />
        {player === dealer && <em>Dealer</em>}
        <b>
          <span>{name}</span>
          <u className={tally}>
            {wins[player]}/{predictions[player]}
          </u>
        </b>
      </div>
      <div className="played">
        <Spot match={match} player={player} />
      </div>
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
    ['left', 55],
    ['top', 0],
    ['right', 55],
  ],
  5: [
    ['left', 56],
    ['left', 22],
    ['right', 22],
    ['right', 56],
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

// Where someone sits on the oval, in degrees clockwise from my seat at the bottom.
function angleOf([side, height]: [Side, number]) {
  if (side === 'top') return 180;
  const rise = (Math.asin((50 - height) / 50) * 180) / Math.PI;
  return side === 'left' ? 90 + rise : 270 - rise;
}

function Ring({ seats, turn }: { seats: [Side, number][]; turn: number | null }) {
  const angles = [0, ...seats.map(angleOf), 360];
  return (
    <div className="ring" aria-hidden="true">
      {angles.slice(1).map((next, player) => {
        const middle = (angles[player] + next) / 2;
        const radians = (middle * Math.PI) / 180;
        const style = {
          left: `${50 - 50 * Math.sin(radians)}%`,
          top: `${50 + 50 * Math.cos(radians)}%`,
          rotate: `${180 + middle}deg`,
        };
        return (
          <svg
            key={player}
            className={player === turn ? 'next' : undefined}
            viewBox="0 0 24 24"
            style={style}
          >
            <path d="M8 4.500l8 7.500-8 7.500" />
          </svg>
        );
      })}
    </div>
  );
}

export function Board({ match }: { match: MatchView }) {
  const seats = SEATS[match.players.length];
  const hasTop = seats.some(([side]) => side === 'top');
  return (
    <div className={hasTop ? 'board has-top' : 'board'} data-players={seats.length + 1}>
      <Ring seats={seats} turn={match.phase === 'play' ? match.turn : null} />
      {seats.map(([side, height], i) => (
        <Place
          key={i}
          match={match}
          player={i + 1}
          side={side}
          style={{ '--y': `${height}%`, '--curve': curveAt(height) } as CSSProperties}
        />
      ))}
      <Place match={match} player={0} side="me" />
    </div>
  );
}

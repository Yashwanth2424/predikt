import type { ReactNode } from 'react';
import { Avatar } from '../../components/Avatar';
import { CrownIcon, SuitIcon } from '../../components/Icons';
import { PlayingCard } from '../../components/PlayingCard';
import { SUIT_NAMES } from '../../game/cards';
import { sum } from '../../game/scores';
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

function Place({ match, player }: { match: MatchView; player: number }) {
  const { players, turn, winner, dealer, wins, predictions, phase } = match;
  const name = namesOf(match)[player];
  const isWinner = player === winner;
  const isTurn = player === turn && (isBidding(match) || phase === 'play');
  const isAway = players[player].status !== 'here';
  const className = [
    'place',
    `player-${player}`,
    isTurn && 'current',
    isWinner && 'won',
    isAway && 'away',
  ];
  return (
    <div className={className.filter(Boolean).join(' ')}>
      <div className="person">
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
        {isWinner && <span className="rays" aria-hidden="true" />}
        <Spot match={match} player={player} />
      </div>
    </div>
  );
}

function TrumpCard({ match: { turnedUp, trump, phase } }: { match: MatchView }) {
  const label = trump ? `${SUIT_NAMES[trump]} trump` : 'No trump';
  return (
    <div className="trump">
      {turnedUp ? <PlayingCard card={turnedUp} text="name" /> : <i className="spot" />}
      <span className="trump-name">
        {trump && <SuitIcon suit={trump} />}
        {phase === 'trump' ? 'Trump open' : label}
      </span>
    </div>
  );
}

const Tally = ({ children, label }: { children: ReactNode; label: string }) => (
  <div className="tally">
    <strong>{children}</strong>
    {label}
  </div>
);

// The others sit at the top in playing order, from my left to my right.
export function Board({ match }: { match: MatchView }) {
  const { players, predictions, wins, round } = match;
  return (
    <div className="board" data-players={players.length}>
      <div className="rivals">
        {players.slice(1).map((_, i) => (
          <Place key={i} match={match} player={i + 1} />
        ))}
      </div>
      <div className="my-side">
        <TrumpCard match={match} />
        <Place match={match} player={0} />
        {isBidding(match) ? (
          <Tally label="tricks predicted">
            {sum(predictions.map((p) => p ?? 0))} of {round}
          </Tally>
        ) : (
          <Tally label="tricks won">
            {wins[0]} of {predictions[0]}
          </Tally>
        )}
      </div>
    </div>
  );
}

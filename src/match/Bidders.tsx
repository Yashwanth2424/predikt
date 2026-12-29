import { Avatar } from '../components/Avatar';
import type { MatchView } from '../game/protocol';
import { namesOf } from './texts';

export const biddingOrder = ({ players, dealer }: MatchView) =>
  players.map((_, i) => (dealer + 1 + i) % players.length);

interface Props {
  match: MatchView;
  isDealing?: boolean;
}

function Bidder({ match, player, isDealing }: Props & { player: number }) {
  const { players, predictions, dealer, turn } = match;
  const said = predictions[player];
  const isTurn = player === turn && !isDealing;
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
      {isDealing ? (
        <span data-pile={player} />
      ) : said !== null ? (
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

export const Bidders = ({ match, isDealing }: Props) => (
  <ol className="bidders" data-players={match.players.length}>
    {biddingOrder(match).map((p) => (
      <Bidder key={p} match={match} player={p} isDealing={isDealing} />
    ))}
  </ol>
);

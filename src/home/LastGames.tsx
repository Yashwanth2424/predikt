import { useState } from 'react';
import { Avatar } from '../components/Avatar';
import { CrownIcon } from '../components/Icons';
import { Looks } from '../components/Looks';
import { Sheet } from '../components/Sheet';
import { plainScore, rankPlayers } from '../game/scores';
import { deleteHistory, hasWon, loadHistory, type PastGame } from '../match/history';
import { joinNames, plural } from '../utils/text';

const dayOf = (date: number) =>
  new Date(date).toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });

function Game({ game }: { game: PastGame }) {
  const { players, date, isAlone, rounds } = game;
  const winners = players.filter((_, p) => hasWon(game, p)).map(({ name }) => name);
  return (
    <li>
      <h3>
        {joinNames(winners)} won
        <small>{dayOf(date)}</small>
      </h3>
      <p>
        {isAlone ? 'With computer' : 'With friends'} · {plural(rounds, 'round')}
      </p>
      <Looks looks={players.map(({ look }) => look)}>
        <ol>
          {rankPlayers(players.map(({ total }) => total)).map((p) => (
            <li key={p} className={hasWon(game, p) ? 'best' : undefined}>
              <Avatar player={p} name={players[p].name} />
              <span>{players[p].name}</span>
              {hasWon(game, p) && <CrownIcon label="Winner" />}
              <b>{plainScore(players[p].total)}</b>
            </li>
          ))}
        </ol>
      </Looks>
    </li>
  );
}

export function LastGames({ onClose }: { onClose: () => void }) {
  const [games, setGames] = useState(loadHistory);
  const [isSure, setIsSure] = useState(false);
  const won = games.filter((game) => hasWon(game, 0)).length;
  return (
    <Sheet title="Last games" onClose={onClose}>
      <p>
        {games.length
          ? `You won ${won} of ${plural(games.length, 'game')}`
          : 'No games yet'}
      </p>
      <ol className="history">
        {games.map((game) => (
          <Game key={game.id} game={game} />
        ))}
      </ol>
      {games.length > 0 && (
        <button
          type="button"
          className="link centred"
          onClick={() => {
            if (isSure) {
              deleteHistory();
              setGames([]);
            } else setIsSure(true);
          }}
        >
          {isSure ? 'Tap again to delete' : 'Delete history'}
        </button>
      )}
    </Sheet>
  );
}

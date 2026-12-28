import { useState, type ReactNode } from 'react';
import { CrownIcon } from '../../components/Icons';
import { Screen } from '../../components/Layout';
import { TopBar } from '../../components/TopBar';
import { plural } from '../../game/game';
import { linkTo } from '../../hooks/useRoute';
import { Confirm } from '../Confirm';
import { MAX_PLAYERS, MIN_PLAYERS, type RoomView } from '../protocol';

interface Props {
  room: RoomView;
  chatButton: ReactNode;
  isHost: boolean;
  canStart: boolean;
  isConnected: boolean;
  onStart: () => void;
  onLeave: () => void;
  onAddComputer: () => void;
  onRemove: (id: string) => void;
}

async function invite(code: string) {
  const url = linkTo({ page: 'room', code });
  const text = `Join my Predikt game. Room code: ${code}`;
  if (navigator.share) {
    await navigator.share({ text, url }).catch(() => {});
    return '';
  }
  try {
    await navigator.clipboard.writeText(url);
    return 'Invite link copied';
  } catch {
    return url;
  }
}

function progress(count: number, host?: string) {
  const missing = MIN_PLAYERS - count;
  if (missing > 0) {
    return host
      ? `Waiting for ${plural(missing, 'more player')}`
      : `${plural(missing, 'more player')} needed`;
  }
  if (host) return `Waiting for ${host} to start`;
  return count === MAX_PLAYERS ? 'Everyone is here' : 'Ready to start';
}

export function LobbyScreen({
  room,
  chatButton,
  isHost,
  canStart,
  isConnected,
  onStart,
  onLeave,
  onAddComputer,
  onRemove,
}: Props) {
  const [message, setMessage] = useState('');
  const [toRemove, setToRemove] = useState('');
  const { code, you, players } = room;
  const host = players.find((p) => p.isHost)?.name;
  const leaving = players.find((p) => p.id === toRemove);

  return (
    <div className="app">
      <TopBar>{chatButton}</TopBar>
      <Screen
        back={{ label: 'Leave', onClick: onLeave }}
        next={{
          label: isHost ? 'Start game' : 'Waiting for host',
          onClick: isHost && canStart && isConnected ? onStart : undefined,
        }}
      >
        <h1 tabIndex={-1} className="visually-hidden">
          Room {code}
        </h1>
        <div className="room-code">
          <small>Room code</small>
          <strong aria-label={[...code].join(' ')}>{code}</strong>
          <button
            type="button"
            className="primary"
            onClick={async () => setMessage(await invite(code))}
          >
            Invite friends
          </button>
        </div>
        <p className="room-status" role="status">
          {isConnected
            ? message || progress(players.length, isHost ? undefined : host)
            : 'Reconnecting…'}
        </p>
        <ol className="seats">
          {players.map((player, i) => (
            <li key={player.id} className={player.isOnline ? undefined : 'away'}>
              <i data-seat={i} className={`avatar player-${i}`}>
                {[...player.name][0].toUpperCase()}
              </i>
              <span>
                {player.name}
                {player.id === you && ' (you)'}
              </span>
              {player.isHost && <CrownIcon label="Host" />}
              {player.isComputer && <small>Computer</small>}
              {!player.isOnline && <small>Offline</small>}
              {isHost && player.id !== you && (
                <button
                  type="button"
                  className="small-button"
                  aria-label={`Remove ${player.name}`}
                  onClick={() =>
                    player.isComputer ? onRemove(player.id) : setToRemove(player.id)
                  }
                >
                  Remove
                </button>
              )}
            </li>
          ))}
          {players.length < MAX_PLAYERS && (
            <li className="free">
              <i />
              <span>Open seat</span>
              {isHost && (
                <button
                  type="button"
                  className="small-button add-computer"
                  onClick={onAddComputer}
                >
                  Add computer
                </button>
              )}
            </li>
          )}
        </ol>
        {leaving && (
          <Confirm
            question={`Remove ${leaving.name}?`}
            answer="Remove"
            onNo={() => setToRemove('')}
            onYes={() => {
              onRemove(leaving.id);
              setToRemove('');
            }}
          />
        )}
      </Screen>
    </div>
  );
}

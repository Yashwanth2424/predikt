import { useState } from 'react';
import { CrownIcon } from '../../components/Icons';
import { Screen } from '../../components/Layout';
import { TopBar } from '../../components/TopBar';
import { linkTo } from '../../hooks/useRoute';
import { Confirm } from '../Confirm';
import { MAX_PLAYERS, MIN_PLAYERS, type RoomView } from '../protocol';

interface Props {
  room: RoomView;
  isHost: boolean;
  isConnected: boolean;
  onStart: () => void;
  onLeave: () => void;
  onRemove: (id: string) => void;
}

async function invite(code: string) {
  const url = linkTo({ page: 'room', code });
  const text = `Play cards with me! Room ${code}`;
  if (navigator.share) {
    await navigator.share({ text, url }).catch(() => {});
    return '';
  }
  try {
    await navigator.clipboard.writeText(url);
    return 'Link copied. Send it to your friends.';
  } catch {
    return url;
  }
}

function progress(count: number, isHost: boolean) {
  const missing = MIN_PLAYERS - count;
  if (missing > 0)
    return `Waiting for ${missing} more ${missing === 1 ? 'player' : 'players'}.`;
  if (count === MAX_PLAYERS) return 'The room is full.';
  return isHost ? 'You can start, or wait for more friends.' : 'Waiting for the start.';
}

export function LobbyScreen({
  room,
  isHost,
  isConnected,
  onStart,
  onLeave,
  onRemove,
}: Props) {
  const [message, setMessage] = useState('');
  const [toRemove, setToRemove] = useState('');
  const { code, you, players } = room;
  const host = players.find((p) => p.isHost)?.name;
  const canStart = isHost && isConnected && players.length >= MIN_PLAYERS;
  const leaving = players.find((p) => p.id === toRemove);

  return (
    <div className="app">
      <TopBar />
      <Screen
        back={{ label: 'Leave', onClick: onLeave }}
        next={{
          label: isHost ? 'Start the game' : `${host ?? 'The host'} starts the game`,
          onClick: canStart ? onStart : undefined,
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
            ? message || progress(players.length, isHost)
            : 'Connecting again…'}
        </p>
        <ol className="seats">
          {players.map((player, i) => (
            <li key={player.id} className={player.isOnline ? undefined : 'away'}>
              <i className={`avatar player-${i}`}>{[...player.name][0].toUpperCase()}</i>
              <span>
                {player.name}
                {player.id === you && ' (you)'}
              </span>
              {player.isHost && <CrownIcon label="Host" />}
              {!player.isOnline && <small>away</small>}
              {isHost && player.id !== you && (
                <button
                  type="button"
                  className="small-button"
                  aria-label={`Remove ${player.name}`}
                  onClick={() => setToRemove(player.id)}
                >
                  Remove
                </button>
              )}
            </li>
          ))}
          {players.length < MAX_PLAYERS && (
            <li className="free">
              <i />
              <span>Free seat</span>
            </li>
          )}
        </ol>
        {leaving && (
          <Confirm
            question={`Remove ${leaving.name} from the room?`}
            answer="Yes, remove"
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

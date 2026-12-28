import { useState, type ReactNode } from 'react';
import { Avatar } from '../../components/Avatar';
import { CrownIcon } from '../../components/Icons';
import { Screen } from '../../components/Layout';
import { TopBar } from '../../components/TopBar';
import { plural, roundsFor } from '../../game/game';
import { linkTo } from '../../hooks/useRoute';
import { Confirm } from '../Confirm';
import { LookEditor } from '../LookEditor';
import { LENGTHS, MAX_PLAYERS, MIN_PLAYERS, type Look, type RoomView } from '../protocol';

interface Props {
  room: RoomView;
  chatButton: ReactNode;
  isHost: boolean;
  canStart: boolean;
  isConnected: boolean;
  onStart: () => void;
  onLeave: () => void;
  onLength: (length: number | null) => void;
  onLook: (look: Look) => void;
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

interface LengthProps {
  length: number | null;
  players: number;
  onChange?: (length: number | null) => void;
}

function GameLength({ length, players, onChange }: LengthProps) {
  const full = roundsFor(Math.max(MIN_PLAYERS, players));
  const choices = [...LENGTHS.filter((rounds) => rounds < full), full];
  const current = Math.min(length ?? full, full);
  const nameOf = (rounds: number) =>
    rounds === full ? 'Full' : rounds === LENGTHS[0] ? 'Quick' : 'Medium';
  if (!onChange) {
    return (
      <p className="length-text">
        {nameOf(current)} game · {current} rounds
      </p>
    );
  }
  return (
    <div className="length" role="group" aria-label="Game length">
      {choices.map((rounds) => (
        <button
          key={rounds}
          type="button"
          aria-pressed={rounds === current}
          onClick={() => onChange(rounds === full ? null : rounds)}
        >
          <b>{nameOf(rounds)}</b>
          <small>{rounds} rounds</small>
        </button>
      ))}
    </div>
  );
}

export function LobbyScreen({
  room,
  chatButton,
  isHost,
  canStart,
  isConnected,
  onStart,
  onLeave,
  onLength,
  onLook,
  onAddComputer,
  onRemove,
}: Props) {
  const [message, setMessage] = useState('');
  const [toRemove, setToRemove] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const { code, you, players } = room;
  const me = players.find((p) => p.id === you);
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
        <GameLength
          length={room.length}
          players={players.length}
          onChange={isHost ? onLength : undefined}
        />
        <ol className="seats">
          {players.map((player, i) => (
            <li
              key={player.id}
              data-seat={i}
              className={player.isOnline ? undefined : 'away'}
            >
              <Avatar player={i} name={player.name} />
              <span>
                {player.name}
                {player.id === you && ' (you)'}
              </span>
              {player.isHost && <CrownIcon label="Host" />}
              {player.isComputer && <small>Computer</small>}
              {!player.isOnline && <small>Offline</small>}
              {player.id === you && (
                <button
                  type="button"
                  className="small-button"
                  aria-label="Change picture"
                  onClick={() => setIsEditing(true)}
                >
                  Change
                </button>
              )}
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
        {isEditing && me && (
          <LookEditor
            look={me.look}
            name={me.name}
            taken={players.filter((p) => p !== me).map((p) => p.look.colour)}
            onChange={onLook}
            onClose={() => setIsEditing(false)}
          />
        )}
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

import { useCallback, useEffect, useState } from 'react';
import { Heading, Screen } from '../components/Layout';
import { Looks } from '../components/Looks';
import { TopBar } from '../components/TopBar';
import { MIN_PLAYERS, type RefusedReason } from '../game/protocol';
import { goTo } from '../hooks/useRoute';
import { MatchScreen } from '../match/MatchScreen';
import { isMyMove } from '../match/texts';
import { saveProfile } from '../profile/profile';
import { allowSound } from '../sounds/sounds';
import { chatSwitch } from '../utils/settings';
import { Bubbles, ChatButton, ChatWindow } from './Chat';
import { FriendsScreen } from './FriendsScreen';
import { LobbyScreen } from './LobbyScreen';
import { leaveSeat, loadOnline } from './seat';
import { useRoom } from './useRoom';

const PROBLEMS: Record<RefusedReason, string> = {
  missing: 'Room not found. Check the code or create a new room.',
  full: 'This room is full.',
  started: 'A game is in progress. You can join when it ends.',
  removed: 'The host removed you from this room.',
};

interface RoomProps {
  code: string;
  onRefused: (reason: RefusedReason) => void;
  onLeave: () => void;
}

function Room({ code, onRefused, onLeave }: RoomProps) {
  const { room, react, chat, bubbles, reactions, endsAt, isConnected, send } = useRoom(
    code,
    onRefused,
  );

  const [wasInLobby, setWasInLobby] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [readUpTo, setReadUpTo] = useState<number | null>(null);
  const hasChat = chatSwitch.use();
  const you = room?.you;
  const lines = chat ?? [];
  const lastLine = lines.at(-1)?.id ?? 0;
  // Messages from before I came in don't count as new.
  if (readUpTo === null && chat) setReadUpTo(lastLine);
  if (isChatOpen && readUpTo !== lastLine) setReadUpTo(lastLine);
  const unread = lines.filter((l) => l.id > (readUpTo ?? 0) && l.from !== you).length;
  const chatButton = <ChatButton unread={unread} onOpen={() => setIsChatOpen(true)} />;

  const leave = () => {
    send({ type: 'leave' });
    onLeave();
  };

  if (!room) {
    return (
      <div className="app">
        <TopBar />
        <Screen
          back={{ label: 'Cancel', onClick: () => goTo({ page: 'friends' }) }}
          next={{ label: 'Joining…' }}
        >
          <Heading title={`Room ${code}`}>Connecting…</Heading>
        </Screen>
      </div>
    );
  }
  const canStart = room.players.length >= MIN_PLAYERS;
  const isHost = room.players.some((p) => p.id === room.you && p.isHost);
  const { match } = room;
  if (!match && !wasInLobby) setWasInLobby(true);
  const playerOf = (id: string) => (match ?? room).players.findIndex((p) => p.id === id);

  const screen = match ? (
    <MatchScreen
      match={match}
      hasJustStarted={wasInLobby}
      reactions={reactions}
      chatButton={chatButton}
      onReact={react}
      endsAt={endsAt}
      isHost={isHost}
      canStart={canStart}
      isConnected={isConnected}
      send={send}
      onLeave={leave}
    />
  ) : (
    <LobbyScreen
      chatButton={chatButton}
      room={room}
      isHost={isHost}
      canStart={canStart}
      isConnected={isConnected}
      onLeave={leave}
      onStart={() => send({ type: 'start' })}
      onLength={(length) => send({ type: 'length', length })}
      onLook={(look) => {
        saveProfile({ look });
        send({ type: 'look', look });
      }}
      onAddComputer={() => send({ type: 'addComputer' })}
      onRemove={(id) => send({ type: 'remove', id })}
    />
  );

  return (
    <Looks looks={(match ?? room).players.map((p) => p.look)}>
      {screen}
      {hasChat && !isChatOpen && <Bubbles lines={bubbles} playerOf={playerOf} />}
      {isChatOpen && (
        <ChatWindow
          lines={lines}
          you={room.you}
          playerOf={playerOf}
          isMyTurn={match !== null && isMyMove(match)}
          onSend={(text) => send({ type: 'chat', text })}
          onClose={() => setIsChatOpen(false)}
        />
      )}
    </Looks>
  );
}

export function Online({ code }: { code?: string }) {
  const [problem, setProblem] = useState('');
  const [seat, setSeat] = useState(() => loadOnline().seat);

  useEffect(allowSound, []);

  const giveUpSeat = useCallback(() => {
    leaveSeat();
    setSeat(null);
  }, []);

  const leave = useCallback(() => {
    giveUpSeat();
    goTo({ page: 'friends' });
  }, [giveUpSeat]);

  const onRefused = useCallback(
    (reason: RefusedReason) => {
      setProblem(PROBLEMS[reason]);
      // A full or busy room can have space later, so stay on the page to try again.
      if (reason === 'full' || reason === 'started') giveUpSeat();
      else leave();
    },
    [giveUpSeat, leave],
  );

  if (code && seat?.code === code) {
    return <Room key={code} code={code} onRefused={onRefused} onLeave={leave} />;
  }
  return (
    <FriendsScreen
      key={code}
      invitedTo={code}
      problem={problem}
      onSeat={() => {
        setProblem('');
        setSeat(loadOnline().seat);
      }}
    />
  );
}

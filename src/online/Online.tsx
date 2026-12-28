import { useCallback, useEffect, useState } from 'react';
import { Heading, Screen } from '../components/Layout';
import { TopBar } from '../components/TopBar';
import { goTo } from '../hooks/useRoute';
import { MatchScreen } from './match/MatchScreen';
import { MIN_PLAYERS, type RefusedReason } from './protocol';
import { FriendsScreen } from './screens/FriendsScreen';
import { LobbyScreen } from './screens/LobbyScreen';
import { leaveSeat, loadOnline } from './seat';
import { allowSound } from './sounds';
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
  const { room, react, reactions, endsAt, isConnected, send } = useRoom(code, onRefused);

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
  if (room.match) {
    return (
      <MatchScreen
        match={room.match}
        reactions={reactions}
        onReact={react}
        endsAt={endsAt}
        isHost={isHost}
        canStart={canStart}
        isConnected={isConnected}
        send={send}
        onLeave={leave}
      />
    );
  }
  return (
    <LobbyScreen
      room={room}
      isHost={isHost}
      canStart={canStart}
      isConnected={isConnected}
      onLeave={leave}
      onStart={() => send({ type: 'start' })}
      onAddComputer={() => send({ type: 'addComputer' })}
      onRemove={(id) => send({ type: 'remove', id })}
    />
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

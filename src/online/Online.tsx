import { useCallback, useState } from 'react';
import { Heading, Screen } from '../components/Layout';
import { TopBar } from '../components/TopBar';
import { goTo } from '../hooks/useRoute';
import { MatchScreen } from './match/MatchScreen';
import type { RefusedReason } from './protocol';
import { FriendsScreen } from './screens/FriendsScreen';
import { LobbyScreen } from './screens/LobbyScreen';
import { leaveSeat, loadOnline } from './seat';
import { useRoom } from './useRoom';

const PROBLEMS: Record<RefusedReason, string> = {
  missing: 'This room does not exist any more. Check the code or create a new room.',
  full: 'This room is already full.',
  started: 'They are already playing. Ask them to let you in after this game.',
  removed: 'The host removed you from the room.',
};

interface RoomProps {
  code: string;
  onRefused: (reason: RefusedReason) => void;
  onLeave: () => void;
}

function Room({ code, onRefused, onLeave }: RoomProps) {
  const { room, endsAt, isConnected, send } = useRoom(code, onRefused);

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
          next={{ label: 'Connecting…' }}
        >
          <Heading title={`Room ${code}`}>Opening the room…</Heading>
        </Screen>
      </div>
    );
  }
  const isHost = room.players.some((p) => p.id === room.you && p.isHost);
  if (room.match) {
    return (
      <MatchScreen
        match={room.match}
        endsAt={endsAt}
        isHost={isHost}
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
      isConnected={isConnected}
      onLeave={leave}
      onStart={() => send({ type: 'start' })}
      onRemove={(id) => send({ type: 'remove', id })}
    />
  );
}

export function Online({ code }: { code?: string }) {
  const [problem, setProblem] = useState('');
  const [seat, setSeat] = useState(() => loadOnline().seat);

  const giveUpSeat = useCallback(() => {
    leaveSeat();
    setSeat(null);
    goTo({ page: 'friends' });
  }, []);

  const onRefused = useCallback(
    (reason: RefusedReason) => {
      setProblem(PROBLEMS[reason]);
      giveUpSeat();
    },
    [giveUpSeat],
  );

  if (code && seat?.code === code) {
    return <Room key={code} code={code} onRefused={onRefused} onLeave={giveUpSeat} />;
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

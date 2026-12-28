import { useEffect, useMemo, useState } from 'react';
import type { Room } from '../../../server/room';
import { rememberTable } from '../../hooks/cardMotion';
import { goTo } from '../../hooks/useRoute';
import { Looks } from '../Looks';
import { MatchScreen } from '../match/MatchScreen';
import type { ClientMessage } from '../protocol';
import { allowSound } from '../sounds';
import { goOn, playAgain, viewOf, waitTime, withMove } from './game';
import { SetupScreen } from './SetupScreen';
import { loadComputerGame, saveComputerGame } from './storage';

const toSetup = () => goTo({ page: 'computer' });

function ComputerGame({ start }: { start: Room }) {
  const [room, setRoom] = useState(start);
  const match = useMemo(() => viewOf(room), [room]);
  const [isNew] = useState(
    () => match?.round === 1 && match.predictions.every((said) => said === null),
  );

  useEffect(() => saveComputerGame({ room }), [room]);

  useEffect(() => {
    const time = waitTime(room);
    if (time === null) return;
    const timer = window.setTimeout(() => {
      rememberTable();
      setRoom(goOn(room));
    }, time);
    return () => window.clearTimeout(timer);
  }, [room]);

  if (!match) return null;

  const send = (message: ClientMessage) => {
    rememberTable();
    switch (message.type) {
      case 'start':
        return setRoom(playAgain(room));
      case 'endGame':
        return toSetup();
      case 'chooseTrump':
      case 'predict':
      case 'play':
      case 'ready':
        return setRoom(withMove(room, message));
    }
  };

  return (
    <Looks looks={match.players.map((p) => p.look)}>
      <MatchScreen
        match={match}
        isAlone
        hasJustStarted={isNew}
        endsAt={null}
        isHost
        canStart
        isConnected
        send={send}
        onLeave={match.phase === 'over' ? () => goTo({ page: 'home' }) : toSetup}
      />
    </Looks>
  );
}

export function Computer({ isPlaying }: { isPlaying?: boolean }) {
  useEffect(allowSound, []);
  const { room } = loadComputerGame();
  return isPlaying && room ? <ComputerGame start={room} /> : <SetupScreen />;
}

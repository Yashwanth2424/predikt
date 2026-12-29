import { useEffect, useMemo, useState } from 'react';
import { Looks } from '../components/Looks';
import type { ClientMessage } from '../game/protocol';
import type { Room } from '../game/room';
import { goTo } from '../hooks/useRoute';
import { MatchScreen } from '../match/MatchScreen';
import { loadProfile } from '../profile/profile';
import { allowSound } from '../sounds/sounds';
import { rememberTable } from '../utils/cardMotion';
import {
  goOn,
  newComputerGame,
  nextMove,
  playAgain,
  viewOf,
  waitTime,
  withMove,
} from './game';
import { Guide } from './Guide';
import { SetupScreen } from './SetupScreen';
import { loadComputerGame, saveComputerGame } from './storage';
import { LESSON_ROUNDS, tipFor } from './tips';

const toHome = () => goTo({ page: 'home' });
const toSetup = () => goTo({ page: 'computer' });

interface GameProps {
  start: Room;
  lesson?: string[];
}

function ComputerGame({ start, lesson }: GameProps) {
  const [room, setRoom] = useState(start);
  const [seen, setSeen] = useState(lesson ?? []);
  const match = useMemo(() => viewOf(room), [room]);
  const [isNew] = useState(
    () => match?.round === 1 && match.predictions.every((said) => said === null),
  );

  const isLesson = lesson !== undefined;
  const [level] = useState(() => (isLesson ? 'normal' : loadComputerGame().level));
  const tip = isLesson && match ? tipFor(match, seen) : null;
  const isReading = tip?.waits ?? false;

  useEffect(() => {
    if (!isLesson) saveComputerGame({ room });
    else if (room.match?.phase === 'over') {
      saveComputerGame({ lesson: null, hasLearned: true });
    } else saveComputerGame({ lesson: { room, seen } });
  }, [room, seen, isLesson]);

  useEffect(() => {
    const time = waitTime(room);
    if (time === null || isReading) return;
    let isOutdated = false;
    const thinking = nextMove(room, level);
    const timer = window.setTimeout(async () => {
      const action = await thinking;
      if (isOutdated) return;
      rememberTable();
      setRoom(goOn(room, action));
    }, time);
    return () => {
      isOutdated = true;
      window.clearTimeout(timer);
    };
  }, [room, isReading, level]);

  if (!match) return null;

  const closeTip = () => tip && setSeen([...seen, tip.id]);

  const send = (message: ClientMessage) => {
    rememberTable();
    closeTip();
    switch (message.type) {
      case 'start':
        return isLesson ? toSetup() : setRoom(playAgain(room));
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
        isLesson={isLesson}
        level={level}
        guide={tip && <Guide tip={tip} onClose={closeTip} />}
        onLeave={match.phase === 'over' || isLesson ? toHome : toSetup}
      />
    </Looks>
  );
}

function startLesson() {
  const { name, look } = loadProfile();
  const lesson = { room: newComputerGame(name, look, 2, LESSON_ROUNDS), seen: [] };
  saveComputerGame({ lesson });
  return lesson;
}

function Lesson() {
  const [{ room, seen }] = useState(() => loadComputerGame().lesson ?? startLesson());
  return <ComputerGame start={room} lesson={seen} />;
}

export function Computer({ view }: { view?: 'game' | 'lesson' }) {
  useEffect(allowSound, []);
  if (view === 'lesson') return <Lesson />;
  const { room } = loadComputerGame();
  return view === 'game' && room ? <ComputerGame start={room} /> : <SetupScreen />;
}

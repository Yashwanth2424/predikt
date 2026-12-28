import { useCallback, useEffect, useRef, useState } from 'react';
import { rememberTable } from '../hooks/cardMotion';
import { connect } from './connection';
import type { ClientMessage, RefusedReason, RoomView } from './protocol';
import type { Reaction } from './reactions';
import { loadOnline } from './seat';
import { play } from './sounds';

const REACTION_TIME = 2200;
let reactionId = 0;

export function useRoom(code: string, onRefused: (reason: RefusedReason) => void) {
  const [room, setRoom] = useState<RoomView | null>(null);
  const [endsAt, setEndsAt] = useState<number | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [reactions, setReactions] = useState<Reaction[]>([]);
  const connection = useRef<ReturnType<typeof connect>>(null);

  useEffect(() => {
    const { name, seat } = loadOnline();
    if (seat?.code !== code) return;
    const current = connect(code, name, seat.key, {
      onRoom: (next) => {
        rememberTable();
        const timeLeft = next.match?.timeLeft ?? null;
        setEndsAt(timeLeft === null ? null : performance.now() + timeLeft);
        setRoom(next);
        setIsConnected(true);
      },
      onReaction: (player, emoji) => {
        const id = ++reactionId;
        play('pop');
        setReactions((list) => [...list, { id, player, emoji }]);
        window.setTimeout(
          () => setReactions((list) => list.filter((r) => r.id !== id)),
          REACTION_TIME,
        );
      },
      onLost: () => setIsConnected(false),
      onRefused,
    });
    connection.current = current;
    return () => current.stop();
  }, [code, onRefused]);

  const send = useCallback(
    (message: ClientMessage) => connection.current?.send(message) ?? false,
    [],
  );

  return { room, reactions, endsAt, isConnected, send };
}

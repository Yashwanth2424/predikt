import { useCallback, useEffect, useRef, useState } from 'react';
import { rememberTable } from '../hooks/cardMotion';
import { connect } from './connection';
import type { ClientMessage, RefusedReason, RoomView } from './protocol';
import { loadOnline } from './seat';

export function useRoom(code: string, onRefused: (reason: RefusedReason) => void) {
  const [room, setRoom] = useState<RoomView | null>(null);
  const [endsAt, setEndsAt] = useState<number | null>(null);
  const [isConnected, setIsConnected] = useState(false);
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

  return { room, endsAt, isConnected, send };
}

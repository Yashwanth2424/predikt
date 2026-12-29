import { useCallback, useEffect, useRef, useState } from 'react';
import type { ChatLine, ClientMessage, RefusedReason, RoomView } from '../game/protocol';
import type { Reaction } from '../match/Reactions';
import { loadProfile } from '../profile/profile';
import { play } from '../sounds/sounds';
import { rememberTable } from '../utils/cardMotion';
import { chatSwitch } from '../utils/settings';
import { connect } from './connection';
import { loadOnline } from './seat';

const REACTION_TIME = 2800;
const BUBBLE_TIME = 4500;
let reactionId = 0;

export function useRoom(code: string, onRefused: (reason: RefusedReason) => void) {
  const [room, setRoom] = useState<RoomView | null>(null);
  const [endsAt, setEndsAt] = useState<number | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [reactions, setReactions] = useState<Reaction[]>([]);
  const [chat, setChat] = useState<ChatLine[] | null>(null);
  const [bubbles, setBubbles] = useState<ChatLine[]>([]);
  const connection = useRef<ReturnType<typeof connect>>(null);

  const show = useCallback((player: number, emoji: number) => {
    const id = ++reactionId;
    play('pop');
    setReactions((list) => [...list, { id, player, emoji }]);
    window.setTimeout(
      () => setReactions((list) => list.filter((r) => r.id !== id)),
      REACTION_TIME,
    );
  }, []);

  useEffect(() => {
    const { name, look } = loadProfile();
    const { seat } = loadOnline();
    if (seat?.code !== code) return;
    const current = connect(code, name, seat.key, look, {
      onRoom: (next) => {
        rememberTable();
        const timeLeft = next.match?.timeLeft ?? null;
        setEndsAt(timeLeft === null ? null : performance.now() + timeLeft);
        setRoom(next);
        setIsConnected(true);
      },
      // My own reaction is shown at the button that I tapped.
      onReaction: (player, emoji) => {
        if (player !== 0) show(player, emoji);
      },
      onChat: (lines, isNew) => {
        setChat((old) => {
          const known = old ?? [];
          const last = known.at(-1)?.id ?? 0;
          return [...known, ...lines.filter(({ id }) => id > last)].slice(-50);
        });
        if (!isNew) return;
        if (chatSwitch.get()) play('message');
        setBubbles((old) => [...old, ...lines]);
        window.setTimeout(
          () => setBubbles((old) => old.filter((line) => !lines.includes(line))),
          BUBBLE_TIME,
        );
      },
      onLost: () => setIsConnected(false),
      onRefused,
    });
    connection.current = current;
    return () => current.stop();
  }, [code, onRefused, show]);

  const send = useCallback(
    (message: ClientMessage) => connection.current?.send(message) ?? false,
    [],
  );

  const react = useCallback(
    (emoji: number) => {
      const isSent = send({ type: 'react', emoji });
      if (isSent) play('pop');
      return isSent;
    },
    [send],
  );

  return { room, react, chat, bubbles, reactions, endsAt, isConnected, send };
}

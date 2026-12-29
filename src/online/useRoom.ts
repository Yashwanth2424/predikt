import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  ChatLine,
  ClientMessage,
  MatchView,
  Move,
  RefusedReason,
  RoomView,
  Seat,
} from '../game/protocol';
import { expected } from '../match/expected';
import type { Reaction } from '../match/Reactions';
import { loadProfile } from '../profile/profile';
import { play } from '../sounds/sounds';
import { rememberTable } from '../utils/cardMotion';
import { chatSwitch } from '../utils/settings';
import { connect } from './connection';
import { loadOnline } from './seat';

const REACTION_TIME = 2800;
const BUBBLE_TIME = 4500;
// How long my own move is shown before the server has answered.
const TRUST_TIME = 1500;
let reactionId = 0;

const isMove = (message: ClientMessage): message is Move =>
  message.type === 'play' || message.type === 'predict' || message.type === 'ready';

const momentOf = ({ round, phase, hand }: MatchView) =>
  `${round} ${phase} ${hand.length}`;

export function useRoom(
  code: string,
  onRefused: (reason: RefusedReason, seats: Seat[]) => void,
) {
  const [room, setRoom] = useState<RoomView | null>(null);
  const [endsAt, setEndsAt] = useState<number | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [reactions, setReactions] = useState<Reaction[]>([]);
  const [chat, setChat] = useState<ChatLine[] | null>(null);
  const [bubbles, setBubbles] = useState<ChatLine[]>([]);
  const [claims, setClaims] = useState<Seat[]>([]);
  const sent = useRef<{ move: Move; moment: string; until: number } | null>(null);
  const latest = useRef<RoomView | null>(null);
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
      onRoom: (answer, seats) => {
        rememberTable();
        // A message from just before my move must not take my card back.
        const { match } = answer;
        const mine = sent.current;
        const isOld =
          match && mine && mine.until > Date.now() && mine.moment === momentOf(match);
        const shown = isOld ? expected(match, mine.move) : null;
        if (!shown) sent.current = null;
        const next = shown ? { ...answer, match: shown } : answer;
        latest.current = next;
        setClaims(seats);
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

  const send = useCallback((message: ClientMessage) => {
    const isSent = connection.current?.send(message) ?? false;
    const old = latest.current;
    if (!isSent || !old?.match || !isMove(message)) return isSent;
    const match = expected(old.match, message);
    if (!match) return isSent;
    const until = Date.now() + TRUST_TIME;
    sent.current = { move: message, moment: momentOf(old.match), until };
    latest.current = { ...old, match };
    rememberTable();
    setRoom(latest.current);
    return isSent;
  }, []);

  const react = useCallback(
    (emoji: number) => {
      const isSent = send({ type: 'react', emoji });
      if (isSent) play('pop');
      return isSent;
    },
    [send],
  );

  return { room, claims, react, chat, bubbles, reactions, endsAt, isConnected, send };
}

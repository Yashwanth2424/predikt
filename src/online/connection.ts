import type {
  ChatLine,
  ClientMessage,
  Look,
  RefusedReason,
  RoomView,
  Seat,
  ServerMessage,
} from '../game/protocol';

const SERVER: string = import.meta.env.VITE_SERVER_URL ?? 'http://localhost:8787';
export const openSocket = (code: string) =>
  new WebSocket(`${SERVER.replace(/^http/, 'ws')}/rooms/${code}`);

const PING_EVERY = 20_000;
const PONG_WITHIN = 8_000;
const MAX_WAIT = 10_000;

export class TooManyRoomsError extends Error {}

export async function createRoom(): Promise<string> {
  const response = await fetch(`${SERVER}/rooms`, {
    method: 'POST',
    signal: AbortSignal.timeout(10_000),
  });
  if (response.status === 429) throw new TooManyRoomsError();
  if (!response.ok) throw new Error(`The server answered ${response.status}`);
  return ((await response.json()) as { code: string }).code;
}

interface Listener {
  onRoom: (room: RoomView, claims: Seat[]) => void;
  onChat: (lines: ChatLine[], isNew: boolean) => void;
  onReaction: (player: number, emoji: number) => void;
  onLost: () => void;
  onRefused: (reason: RefusedReason, seats: Seat[]) => void;
}

// Stays connected to a room and comes back by itself after losing internet.
export function connect(
  code: string,
  name: string,
  key: string,
  look: Look | null,
  { onRoom, onChat, onReaction, onLost, onRefused }: Listener,
) {
  let socket: WebSocket | null = null;
  let failures = 0;
  let isStopped = false;
  let retryTimer = 0;
  let pingTimer = 0;
  let pongTimer = 0;

  const send = (message: ClientMessage) => {
    if (socket?.readyState !== WebSocket.OPEN) return false;
    socket.send(JSON.stringify(message));
    return true;
  };

  const drop = () => {
    window.clearTimeout(retryTimer);
    window.clearInterval(pingTimer);
    window.clearTimeout(pongTimer);
    const old = socket;
    socket = null;
    old?.close();
  };

  const retry = () => {
    drop();
    if (isStopped) return;
    onLost();
    retryTimer = window.setTimeout(open, Math.min(MAX_WAIT, 500 * 2 ** failures++));
  };

  const ping = () => {
    if (socket?.readyState !== WebSocket.OPEN) return;
    socket.send('ping');
    window.clearTimeout(pongTimer);
    pongTimer = window.setTimeout(retry, PONG_WITHIN);
  };

  function open() {
    drop();
    const current = openSocket(code);
    socket = current;
    pongTimer = window.setTimeout(retry, PONG_WITHIN);
    current.onopen = () => {
      if (current !== socket) return;
      send({ type: 'join', name, key, look });
      pingTimer = window.setInterval(ping, PING_EVERY);
    };
    current.onmessage = ({ data }: MessageEvent<string>) => {
      if (current !== socket) return;
      window.clearTimeout(pongTimer);
      if (data === 'pong') return;
      const message = JSON.parse(data) as ServerMessage;
      if (message.type === 'refused') {
        stop();
        onRefused(message.reason, message.seats ?? []);
        return;
      }
      if (message.type !== 'room') return;
      failures = 0;
      if (message.chat) onChat(message.chat.lines, message.chat.isNew);
      else if (message.reaction)
        onReaction(message.reaction.player, message.reaction.emoji);
      else onRoom(message.room, message.claims ?? []);
    };
    current.onclose = () => {
      if (current === socket) retry();
    };
  }

  // Phones freeze pages in the background, so check the connection right after coming back.
  const wakeUp = () => {
    if (document.visibilityState !== 'visible') return;
    if (socket?.readyState === WebSocket.OPEN) ping();
    else if (socket?.readyState !== WebSocket.CONNECTING) open();
  };

  function stop() {
    isStopped = true;
    drop();
    document.removeEventListener('visibilitychange', wakeUp);
    window.removeEventListener('online', wakeUp);
  }

  document.addEventListener('visibilitychange', wakeUp);
  window.addEventListener('online', wakeUp);
  open();
  return { send, stop };
}

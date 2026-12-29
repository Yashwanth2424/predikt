import type { ClientMessage, RefusedReason, ServerMessage } from '../game/protocol';
import { openSocket } from './connection';
import { saveSeat } from './seat';

const MAX_WAIT = 90_000;

interface Listener {
  onAccepted: () => void;
  onRefused: (reason: RefusedReason) => void;
}

// Asks for a seat that belongs to another device or browser. The host has to agree.
export function claimSeat(code: string, id: string, { onAccepted, onRefused }: Listener) {
  const key = crypto.randomUUID();
  const socket = openSocket(code);
  let isDone = false;

  const stop = () => {
    isDone = true;
    window.clearTimeout(timer);
    socket.close();
  };
  const refuse = (reason: RefusedReason) => {
    if (isDone) return;
    stop();
    onRefused(reason);
  };
  const timer = window.setTimeout(() => refuse('nobody'), MAX_WAIT);

  socket.onopen = () =>
    socket.send(JSON.stringify({ type: 'claim', id, key } satisfies ClientMessage));
  socket.onclose = () => refuse('lost');
  socket.onmessage = ({ data }: MessageEvent<string>) => {
    const message = JSON.parse(data) as ServerMessage;
    if (message.type === 'refused') refuse(message.reason);
    if (message.type !== 'accepted' || isDone) return;
    stop();
    saveSeat({ code, key });
    onAccepted();
  };
  return stop;
}

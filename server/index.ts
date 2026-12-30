import { DurableObject } from 'cloudflare:workers';
import {
  continueIfReady,
  isWaitingForMove,
  move,
  timeUp,
  withDeadline,
  withTimeToLook,
  type Match,
} from '../src/game/match';
import {
  isCode,
  MAX_PLAYERS,
  MIN_PLAYERS,
  type ChatLine,
  type Look,
  type Move,
  type RefusedReason,
  type RoomView,
  type Seat,
  type ServerMessage,
} from '../src/game/protocol';
import {
  addToChat,
  emptySeats,
  hostOf,
  isOnlyPerson,
  join,
  newCode,
  newRoom,
  presenceOf,
  readMessage,
  seatOf,
  startIn,
  viewFor,
  withComputer,
  withKey,
  withLook,
  withoutPlayer,
  type Room,
} from '../src/game/room';

interface Env {
  ROOMS: DurableObjectNamespace<GameRoom>;
  ALLOWED_ORIGINS: string;
  NEW_ROOMS: RateLimit;
}

type Extra = Omit<Extract<ServerMessage, { type: 'room' }>, 'type' | 'room'>;

const KEEP_FOR = 12 * 60 * 60 * 1000;
const MAX_SOCKETS = 24;
const MAX_MESSAGE = 1000;
const REACTION_PAUSE = 600;
const CHAT_PAUSE = 500;
const CLAIM_PAUSE = 500;

// A socket belongs to a player, or to someone who asks for the seat of a player.
interface Claim {
  claims: string;
  key: string;
}

const send = (socket: WebSocket, message: ServerMessage) => {
  try {
    socket.send(JSON.stringify(message));
  } catch {
    // The socket closed in the meantime.
  }
};

const attachmentOf = (socket: WebSocket) =>
  socket.deserializeAttachment() as string | Claim | null;

const playerIdOf = (socket: WebSocket) => {
  const attachment = attachmentOf(socket);
  return typeof attachment === 'string' ? attachment : null;
};

const claimOf = (socket: WebSocket) => {
  const attachment = attachmentOf(socket);
  return typeof attachment === 'string' ? null : attachment;
};

export class GameRoom extends DurableObject<Env> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }

  private lastTimes = new Map<string, number>();

  private get room() {
    return this.ctx.storage.kv.get<Room>('room');
  }

  async create(code: string) {
    if (this.room) return false;
    await this.update({ ...newRoom(code), expiresAt: Date.now() + KEEP_FOR });
    return true;
  }

  private async update(room: Room) {
    this.ctx.storage.kv.put('room', room);
    const deadline = this.online().size ? room.match?.deadline : null;
    await this.ctx.storage.setAlarm(Math.min(deadline ?? Infinity, room.expiresAt));
    this.tellEveryone();
  }

  private updateMatch(room: Room, match: Match) {
    const presence = presenceOf(room, this.online());
    return this.update({ ...room, match: withDeadline(match, presence, Date.now()) });
  }

  async alarm() {
    const room = this.room;
    if (!room) return;
    const now = Date.now();
    const isEmpty = this.online().size === 0;
    if (now >= room.expiresAt) {
      if (isEmpty) await this.ctx.storage.deleteAll();
      else await this.update({ ...room, expiresAt: now + KEEP_FOR });
      return;
    }
    const { match } = room;
    if (isEmpty || !match?.deadline || match.deadline > now) await this.update(room);
    else await this.updateMatch(room, timeUp(match));
  }

  async fetch() {
    if (this.ctx.getWebSockets().length >= MAX_SOCKETS) {
      return new Response('Too many connections', { status: 429 });
    }
    const { 0: client, 1: server } = new WebSocketPair();
    this.ctx.acceptWebSocket(server);
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(socket: WebSocket, data: string | ArrayBuffer) {
    if (typeof data !== 'string' || data.length > MAX_MESSAGE) return;
    const message = readMessage(data);
    if (!message) return;
    const room = this.room;
    if (!room) return this.refuse(socket, 'missing');

    if (message.type === 'join') return this.join(socket, room, message);
    const playerId = playerIdOf(socket);
    if (message.type === 'claim') {
      return playerId ? undefined : this.claim(socket, room, message);
    }
    if (!playerId) return;
    const isHost = hostOf(room, this.online()) === playerId;

    switch (message.type) {
      case 'leave':
        return this.removePlayer(room, playerId);
      case 'remove':
        if (!isHost || room.match || message.id === playerId) return;
        return this.removePlayer(room, message.id, 'removed');
      case 'look':
        if (!room.match) await this.update(withLook(room, playerId, message.look));
        return;
      case 'length':
        if (isHost && !room.match) await this.update({ ...room, length: message.length });
        return;
      case 'addComputer':
        if (!isHost || room.players.length >= MAX_PLAYERS) return;
        if (!room.match) await this.update(withComputer(room));
        return;
      case 'start':
        if (!isHost || room.players.length < MIN_PLAYERS) return;
        if (room.match && room.match.phase !== 'over') return;
        return this.updateMatch(room, startIn(room));
      case 'endGame':
        if (isHost) await this.update({ ...room, match: null });
        return;
      case 'answer':
        if (isHost) await this.answer(room, message.id, message.isOk);
        return;
      case 'react':
        return this.react(room, playerId, message.emoji);
      case 'chat':
        return this.chat(room, playerId, message.text);
      default:
        return this.play(room, playerId, message);
    }
  }

  private async play(room: Room, playerId: string, action: Move) {
    const seat = seatOf(room, playerId);
    if (!room.match || seat < 0) return;
    const next = move(room.match, seat, action, presenceOf(room, this.online()));
    if (!next) return;
    // Being ready for the next round doesn't restart the clock for the others.
    if (next.phase === 'result') await this.update({ ...room, match: next });
    else await this.updateMatch(room, next);
  }

  private isTooFast(key: string, pause: number) {
    const now = Date.now();
    if (now - (this.lastTimes.get(key) ?? 0) < pause) return true;
    this.lastTimes.set(key, now);
    return false;
  }

  private react(room: Room, playerId: string, emoji: number) {
    const seat = seatOf(room, playerId);
    if (seat < 0 || this.isTooFast(`react ${playerId}`, REACTION_PAUSE)) return;
    this.sendToAll(room, (view, id) => {
      const players = view.match?.players.length;
      if (!players) return null;
      return {
        reaction: { player: (seat - seatOf(room, id) + players) % players, emoji },
      };
    });
  }

  private get chatLines() {
    return this.ctx.storage.kv.get<ChatLine[]>('chat') ?? [];
  }

  private chat(room: Room, playerId: string, text: string) {
    const player = room.players.find((p) => p.id === playerId);
    if (!player || this.isTooFast(`chat ${playerId}`, CHAT_PAUSE)) return;
    const before = this.chatLines;
    const lines = addToChat(before, player, text);
    if (lines === before) return;
    this.ctx.storage.kv.put('chat', lines);
    this.sendToAll(room, () => ({ chat: { lines: lines.slice(-1), isNew: true } }));
  }

  webSocketClose(socket: WebSocket) {
    return this.lost(socket);
  }

  webSocketError(socket: WebSocket) {
    return this.lost(socket);
  }

  // Nobody has to wait the full time for a person who isn't there any more.
  private async lost(socket: WebSocket) {
    const room = this.room;
    const online = this.online(socket);
    if (room?.match && online.size) {
      const presence = presenceOf(room, online);
      const next = continueIfReady(room.match, presence);
      const match = withDeadline(next, presence, Date.now());
      const isSooner = (match.deadline ?? 0) < (room.match.deadline ?? 0);
      if (next !== room.match || (isWaitingForMove(next) && isSooner)) {
        this.ctx.storage.kv.put('room', { ...room, match });
        await this.ctx.storage.setAlarm(match.deadline ?? room.expiresAt);
      }
    }
    this.tellEveryone(socket);
  }

  private async join(
    socket: WebSocket,
    room: Room,
    { name, key, look }: { name: string; key: string; look?: Look | null },
  ) {
    const wasEmpty = this.online().size === 0;
    const result = join(room, name, key, look);
    if ('refused' in result) {
      return this.refuse(socket, result.refused, emptySeats(room, this.online()));
    }
    socket.serializeAttachment(result.player.id);

    const next = { ...result.room, expiresAt: Date.now() + KEEP_FOR };
    const { match } = next;
    const isTheirTurn = match?.seats[match.turn].id === result.player.id;
    // The clock stops while nobody is there.
    if (match && wasEmpty) {
      await this.updateMatch(next, match);
    } else if (match && isTheirTurn && isWaitingForMove(match)) {
      await this.update({ ...next, match: withTimeToLook(match, Date.now()) });
    } else {
      await this.update(next);
    }
    const view = viewFor(next, result.player.id, this.online(), Date.now());
    const chat = { lines: this.chatLines, isNew: false };
    send(socket, { type: 'room', room: view, chat });
  }

  private async removePlayer(room: Room, id: string, reason?: RefusedReason) {
    for (const socket of this.ctx.getWebSockets()) {
      if (playerIdOf(socket) !== id) continue;
      socket.serializeAttachment(null);
      if (reason) this.refuse(socket, reason);
      else socket.close(1000);
    }
    const next = withoutPlayer(room, id);
    if (!next.match) return this.update(next);
    const match = continueIfReady(next.match, presenceOf(next, this.online()));
    const wasTheirTurn = match.seats[match.turn].id === id && isWaitingForMove(match);
    if (match !== next.match || wasTheirTurn) await this.updateMatch(next, match);
    else await this.update(next);
  }

  // Someone lost their key, for example because they changed the browser.
  private async claim(
    socket: WebSocket,
    room: Room,
    { id, key }: { id: string; key: string },
  ) {
    const online = this.online();
    if (!emptySeats(room, online).some((seat) => seat.id === id)) {
      return this.refuse(socket, 'started');
    }
    if (this.isTooFast('claim', CLAIM_PAUSE) || this.claimsFor(id).length) {
      return this.refuse(socket, 'denied');
    }
    socket.serializeAttachment({ claims: id, key } satisfies Claim);
    // Alone with computer players there is nobody to ask, and nobody to cheat.
    if (isOnlyPerson(room, id)) return this.answer(room, id, true);
    if (!hostOf(room, online)) return this.refuse(socket, 'nobody');
    this.tellEveryone();
  }

  private claimsFor(id: string, leaving?: WebSocket) {
    return this.ctx
      .getWebSockets()
      .filter(
        (s) =>
          s !== leaving && s.readyState === WebSocket.OPEN && claimOf(s)?.claims === id,
      );
  }

  private async answer(room: Room, id: string, isOk: boolean) {
    const socket = this.claimsFor(id).at(0);
    const claim = socket && claimOf(socket);
    if (!socket || !claim) return;
    const isFree = emptySeats(room, this.online()).some((seat) => seat.id === id);
    if (!isOk || !isFree) {
      this.refuse(socket, 'denied');
      return this.tellEveryone();
    }
    socket.serializeAttachment(null);
    await this.update(withKey(room, id, claim.key));
    send(socket, { type: 'accepted' });
    socket.close(1000);
  }

  private refuse(socket: WebSocket, reason: RefusedReason, seats?: Seat[]) {
    socket.serializeAttachment(null);
    send(socket, { type: 'refused', reason, seats });
    socket.close(1000);
  }

  private online(leaving?: WebSocket) {
    const ids = this.ctx
      .getWebSockets()
      .filter((s) => s !== leaving && s.readyState === WebSocket.OPEN)
      .map(playerIdOf);
    return new Set(ids.filter((id) => id !== null));
  }

  private tellEveryone(leaving?: WebSocket) {
    const room = this.room;
    if (room) this.sendToAll(room, () => ({}), leaving);
  }

  private sendToAll(
    room: Room,
    extraFor: (view: RoomView, id: string) => Extra | null,
    leaving?: WebSocket,
  ) {
    const online = this.online(leaving);
    const host = hostOf(room, online);
    const claims = emptySeats(room, online).filter(
      ({ id }) => this.claimsFor(id, leaving).length,
    );
    for (const socket of this.ctx.getWebSockets()) {
      const id = playerIdOf(socket);
      if (socket === leaving || !id) continue;
      const view = viewFor(room, id, online, Date.now());
      const extra = extraFor(view, id);
      const forHost = id === host && claims.length ? { claims } : {};
      if (extra) send(socket, { type: 'room', room: view, ...forHost, ...extra });
    }
  }
}

// One home has many IPv6 addresses. Their first four parts are the same.
const networkOf = (ip: string) =>
  ip.includes(':') ? ip.split(':').slice(0, 4).join(':') : ip;

async function createRoom(env: Env, ip: string) {
  const { success } = await env.NEW_ROOMS.limit({ key: networkOf(ip) });
  if (!success) return new Response('Too many new rooms', { status: 429 });
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = newCode();
    if (await env.ROOMS.getByName(code).create(code)) return Response.json({ code });
  }
  return new Response('No free code', { status: 503 });
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') ?? '';
    if (!env.ALLOWED_ORIGINS.split(',').includes(origin)) {
      return new Response('Not allowed', { status: 403 });
    }
    const [, section, code] = new URL(request.url).pathname.split('/');
    if (section !== 'rooms') return new Response('Not found', { status: 404 });

    if (!code) {
      if (request.method !== 'POST') return new Response('Use POST', { status: 405 });
      const response = await createRoom(
        env,
        request.headers.get('CF-Connecting-IP') ?? '',
      );
      const headers = new Headers(response.headers);
      headers.set('Access-Control-Allow-Origin', origin);
      return new Response(response.body, { status: response.status, headers });
    }
    if (!isCode(code)) return new Response('Not found', { status: 404 });
    if (request.headers.get('Upgrade') !== 'websocket') {
      return new Response('Expected a WebSocket', { status: 426 });
    }
    return env.ROOMS.getByName(code).fetch(request);
  },
} satisfies ExportedHandler<Env>;

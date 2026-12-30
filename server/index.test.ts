import { afterAll, beforeAll, expect, test } from 'vitest';
import { createTestHarness } from 'wrangler';
import type {
  ClientMessage,
  MatchView,
  RoomView,
  ServerMessage,
} from '../src/game/protocol';

const ORIGIN = 'https://predikt.test';
const server = createTestHarness({
  workers: [
    {
      configPath: new URL('./wrangler.jsonc', import.meta.url),
      vars: { ALLOWED_ORIGINS: ORIGIN },
    },
  ],
});

beforeAll(async () => {
  await server.listen();
}, 60_000);

afterAll(() => server.close());

let networks = 0;
const newNetwork = () => `203.0.113.${++networks}`;

const createRoom = (network: string, origin = ORIGIN) =>
  server.fetch('/rooms', {
    method: 'POST',
    headers: { Origin: origin, 'CF-Connecting-IP': network },
  });

async function newRoom() {
  const response = await createRoom(newNetwork());
  return ((await response.json()) as { code: string }).code;
}

const openSocket = (code: string, network = newNetwork(), origin = ORIGIN) =>
  server.fetch(`/rooms/${code}`, {
    headers: { Origin: origin, Upgrade: 'websocket', 'CF-Connecting-IP': network },
  });

async function connect(
  code: string,
  name: string,
  key: string = crypto.randomUUID(),
  network?: string,
) {
  const { webSocket: socket } = await openSocket(code, network);
  if (!socket) throw new Error('No WebSocket');
  const texts: string[] = [];
  let look = () => {};
  socket.addEventListener('message', ({ data }) => {
    texts.push(String(data));
    look();
  });
  socket.accept();

  const last = () => JSON.parse(texts.at(-1) ?? 'null') as ServerMessage | null;
  const player = {
    key,
    texts,
    send: (message: ClientMessage) => socket.send(JSON.stringify(message)),
    close: () => socket.close(1000),
    message: (isRight: (message: ServerMessage) => boolean) =>
      new Promise<ServerMessage>((resolve) => {
        look = () => {
          const message = last();
          if (message && isRight(message)) resolve(message);
        };
        look();
      }),
    room: async (isRight: (room: RoomView) => boolean = () => true) => {
      const message = await player.message((m) => m.type === 'room' && isRight(m.room));
      if (message.type !== 'room') throw new Error(message.type);
      return message.room;
    },
  };
  player.send({ type: 'join', name, key });
  return player;
}

type Player = Awaited<ReturnType<typeof connect>>;

async function roomWithThree() {
  const code = await newRoom();
  const players: Player[] = [];
  for (const name of ['Anna', 'Ben', 'Cara']) {
    players.push(await connect(code, name));
    await players.at(-1)!.room();
  }
  await players[0].room((room) => room.players.length === 3);
  return { code, players };
}

const matchesOf = (players: Player[], isRight: (match: MatchView) => boolean) =>
  Promise.all(
    players.map(async (player) => {
      const { match } = await player.room((r) => Boolean(r.match && isRight(r.match)));
      return match!;
    }),
  );

const nextOne = (matches: MatchView[]) => matches.findIndex(({ turn }) => turn === 0);

async function untilPredicting(players: Player[], round: number) {
  const matches = await matchesOf(
    players,
    (m) => m.round === round && (m.phase === 'trump' || m.phase === 'predict'),
  );
  if (matches[0].phase === 'predict') return matches;
  players[nextOne(matches)].send({ type: 'chooseTrump', suit: 'r' });
  return matchesOf(players, (m) => m.round === round && m.phase === 'predict');
}

async function started() {
  const { code, players } = await roomWithThree();
  players[0].send({ type: 'start' });
  return { code, players, matches: await untilPredicting(players, 1) };
}

// Messages of one player arrive in order. When the chat line is there, the message
// before it was handled too.
async function sendAndWait(player: Player, message: ClientMessage, text: string) {
  player.send(message);
  player.send({ type: 'chat', text });
  await player.message((m) => m.type === 'room' && m.chat?.lines.at(-1)?.text === text);
  return player.room();
}

async function finishRound(players: Player[]) {
  for (let i = 0; i < players.length; i++) {
    const matches = await matchesOf(
      players,
      (m) => m.predictions.filter((p) => p !== null).length === i,
    );
    const p = nextOne(matches);
    const tricks = matches[p].forbidden === 0 ? 1 : 0;
    players[p].send({ type: 'predict', tricks });
  }
  for (let i = 0; i < players.length; i++) {
    const matches = await matchesOf(
      players,
      (m) => m.phase === 'play' && m.table.length === i,
    );
    const p = nextOne(matches);
    players[p].send({ type: 'play', card: matches[p].playable[0] });
  }
  await matchesOf(players, (m) => m.phase === 'result');
  for (const player of players) player.send({ type: 'ready' });
}

const cardsIn = (value: unknown) =>
  (JSON.stringify(value).match(/"([rybg]\d+|W|J)"/g) ?? []).map((c) => c.slice(1, -1));

test('nobody receives the cards or the key of another player', async () => {
  const { players } = await started();
  for (const round of [1, 2]) {
    const matches = await untilPredicting(players, round);
    for (const match of matches) {
      const visible = [...match.hand, ...(match.turnedUp ? [match.turnedUp] : [])];
      expect(match.hand).toHaveLength(round);
      expect(new Set(cardsIn(match))).toEqual(new Set(visible));
    }
    if (round === 1) await finishRound(players);
  }
  for (const player of players) {
    const received = player.texts.join();
    expect(received).not.toContain('"hands"');
    for (const { key } of players) expect(received).not.toContain(key);
  }
}, 30_000);

test('a move is refused when it is not the turn of that player', async () => {
  const { players, matches } = await started();
  const right = nextOne(matches);
  const wrong = (right + 1) % players.length;

  const tooEarly = await sendAndWait(players[wrong], { type: 'predict', tricks: 0 }, 'a');
  expect(tooEarly.match?.predictions).toEqual([null, null, null]);

  const inTime = await sendAndWait(players[right], { type: 'predict', tricks: 0 }, 'b');
  expect(inTime.match?.predictions).toEqual([0, null, null]);
});

test('the same key gives a player the seat and the cards back', async () => {
  const { code, players, matches } = await started();
  const before = await players[1].room();
  players[1].close();

  const stranger = await connect(code, 'Ben');
  expect(await stranger.message(() => true)).toMatchObject({
    type: 'refused',
    reason: 'started',
  });

  const again = await (await connect(code, 'Ben', players[1].key)).room();
  expect(again.you).toBe(before.you);
  expect(again.match?.hand).toEqual(matches[1].hand);
});

test('only the host can start a game or remove a player', async () => {
  const { players } = await roomWithThree();
  const [host, guest, other] = players;
  const { players: seats } = await host.room();

  const afterStart = await sendAndWait(guest, { type: 'start' }, 'a');
  expect(afterStart.match).toBeNull();
  await new Promise((done) => setTimeout(done, 600));
  const afterRemove = await sendAndWait(guest, { type: 'remove', id: seats[2].id }, 'b');
  expect(afterRemove.players).toHaveLength(3);

  host.send({ type: 'remove', id: seats[2].id });
  expect(await other.message((m) => m.type === 'refused')).toMatchObject({
    reason: 'removed',
  });
  host.send({ type: 'addComputer' });
  await host.room((room) => room.players.length === 3);
  host.send({ type: 'start' });
  expect((await host.room((room) => room.match !== null)).match?.round).toBe(1);
});

test('a wrong origin gets 403', async () => {
  const code = await newRoom();
  expect((await createRoom(newNetwork(), 'https://other.test')).status).toBe(403);
  expect((await openSocket(code, undefined, 'https://other.test')).status).toBe(403);
});

// Tries again when a new minute starts between the requests.
test(
  'the 11th new room in a minute gets 429, but joining still works',
  { retry: 2 },
  async () => {
    const network = newNetwork();
    const codes: string[] = [];
    for (let i = 0; i < 10; i++) {
      const response = await createRoom(network);
      expect(response.status).toBe(200);
      codes.push(((await response.json()) as { code: string }).code);
    }
    expect((await createRoom(network)).status).toBe(429);
    expect((await createRoom(newNetwork())).status).toBe(200);

    const player = await connect(codes[0], 'Anna', undefined, network);
    expect((await player.room()).players).toHaveLength(1);
  },
);

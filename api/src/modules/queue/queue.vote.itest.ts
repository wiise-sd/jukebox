// Teste de integração: precisa do Postgres no ar. O YouTube é simulado.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { after, before, beforeEach, mock, test } from 'node:test';
import type { ErrorNotification, RoomStateEvent } from '@pula-essa/shared';
import { like } from 'drizzle-orm';
import jwt from 'jsonwebtoken';
import { Server } from 'socket.io';
import { io as connect, type Socket } from 'socket.io-client';
import { db } from '../../config/database.js';
import { env } from '../../config/env.js';
import { rooms } from '../../db/schema.js';
import { addTrack, getRoomState } from './queue.service.js';
import { registerQueueHandlers, type AppServer } from './queue.socket.js';

const PREFIX = `teste-${randomUUID()}`;
const httpServer = createServer();
const server: AppServer = new Server(httpServer);
server.on('connection', (socket) => registerQueueHandlers(server, socket));
const clients: Socket[] = [];
let roomSlug: string;

mock.method(globalThis, 'fetch', async () =>
  Response.json({ title: 'Música', thumbnail_url: 'https://example.com/t.jpg' }),
);

before(async () => {
  httpServer.listen(0); // porta livre qualquer
  await once(httpServer, 'listening');
});

// cada teste ganha uma sala com uma música tocando e duas na espera
beforeEach(async () => {
  roomSlug = `${PREFIX}-${randomUUID().slice(0, 8)}`;
  await db.insert(rooms).values({ slug: roomSlug, name: 'Teste', hostPinHash: 'sem-pin' });
  for (const n of [1, 2, 3]) {
    await addTrack({ roomSlug, youtubeUrlOrId: `video-0000${n}`, addedBy: 'Ana' });
  }
});

after(async () => {
  for (const client of clients) client.close();
  await server.close();
  await db.delete(rooms).where(like(rooms.slug, `${PREFIX}%`));
  await db.$client.end();
});

const tokenFor = (nickname: string) =>
  jwt.sign({ nickname }, env.JWT_SECRET, { subject: nickname, expiresIn: '1h' });

/** Conecta uma pessoa. Sem apelido, só assiste. */
async function join(nickname?: string) {
  const { port } = httpServer.address() as AddressInfo;
  const client = connect(`http://localhost:${port}`, { transports: ['websocket'] });
  clients.push(client);
  const userToken = nickname && tokenFor(nickname);
  const joined = new Promise<RoomStateEvent>((resolve) => client.once('room:state', resolve));
  client.emit('room:join', { roomSlug, userToken });
  const state = await joined;

  const vote = (itemId: string) =>
    client.emitWithAck('vote:skip', { roomSlug, itemId, userToken: userToken ?? 'sem-token' });
  return { client, state, vote };
}

const playing = async () => (await getRoomState(roomSlug)).currentTrack!.youtubeVideoId;

test('a música só é pulada quando a maioria vota', { timeout: 5000 }, async () => {
  const [ana, bia, caio] = [await join('ana'), await join('bia'), await join('caio')];
  const itemId = caio.state.currentTrack!.id;
  assert.deepEqual(caio.state.skipVote, { votes: 0, needed: 2 });

  assert.equal(await ana.vote(itemId), true);
  await ana.vote(itemId); // repetido não soma
  assert.equal(await playing(), 'video-00001');
  assert.deepEqual((await getRoomState(roomSlug)).skipVote, { votes: 1, needed: 2 });

  await bia.vote(itemId);
  assert.equal(await playing(), 'video-00002');
  assert.deepEqual((await getRoomState(roomSlug)).skipVote, { votes: 0, needed: 2 });
});

test('votos simultâneos e atrasados pulam uma música só', { timeout: 5000 }, async () => {
  const [ana, bia, caio] = [await join('ana'), await join('bia'), await join('caio')];
  const itemId = caio.state.currentTrack!.id;
  await ana.vote(itemId);

  await Promise.all([bia.vote(itemId), caio.vote(itemId)]);
  const after = await getRoomState(roomSlug);
  assert.equal(await playing(), 'video-00002');
  assert.equal(after.queue.length, 1);

  // um voto na música que já saiu não pode apagar os votos da atual
  await bia.vote(after.currentTrack!.id);
  await ana.vote(itemId);
  assert.deepEqual((await getRoomState(roomSlug)).skipVote, { votes: 1, needed: 2 });
});

test('só vota quem entrou na sala com a própria conta', { timeout: 5000 }, async () => {
  const visitor = await join();
  const itemId = visitor.state.currentTrack!.id;
  let error: ErrorNotification | undefined;
  visitor.client.on('error:notification', (received) => (error = received));

  assert.equal(await visitor.vote(itemId), false);
  assert.equal(error?.code, 'UNAUTHORIZED_USER');

  // token válido, mas a conexão não entrou na sala com ele
  const userToken = tokenFor('intruso');
  assert.equal(await visitor.client.emitWithAck('vote:skip', { roomSlug, itemId, userToken }), false);
  assert.equal(error?.code, 'VALIDATION_ERROR');
});

test('uma conexão não se passa por várias pessoas', { timeout: 5000 }, async () => {
  const ana = await join('ana');
  const itemId = ana.state.currentTrack!.id;
  const userToken = tokenFor('outra');
  await ana.vote(itemId);

  // esperar a resposta: senão o voto chega antes de o segundo room:join terminar
  const rejoined = new Promise((resolve) => ana.client.once('room:state', resolve));
  ana.client.emit('room:join', { roomSlug, userToken });
  await rejoined;
  await ana.client.emitWithAck('vote:skip', { roomSlug, itemId, userToken });

  assert.equal(await playing(), 'video-00001');
});

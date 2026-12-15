// Teste de integração: precisa do Postgres no ar. O YouTube é simulado.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { after, before, mock, test } from 'node:test';
import type { ErrorNotification, RoomStateEvent } from '@pula-essa/shared';
import { eq } from 'drizzle-orm';
import jwt from 'jsonwebtoken';
import { Server } from 'socket.io';
import { io as connect, type Socket } from 'socket.io-client';
import { db } from '../../config/database.js';
import { env } from '../../config/env.js';
import { rooms } from '../../db/schema.js';
import { registerQueueHandlers, type AppServer } from './queue.socket.js';

const roomSlug = `teste-${randomUUID()}`;
const httpServer = createServer();
const server: AppServer = new Server(httpServer);
server.on('connection', (socket) => registerQueueHandlers(server, socket));
const clients: Socket[] = [];

mock.method(globalThis, 'fetch', async () =>
  Response.json({ title: 'Música', thumbnail_url: 'https://example.com/t.jpg' }),
);

// o socket só confere o token, então não precisa existir conta no banco
const tokenFor = (nickname: string) =>
  jwt.sign({ nickname }, env.JWT_SECRET, { subject: randomUUID(), expiresIn: '1h' });

before(async () => {
  await db.insert(rooms).values({ slug: roomSlug, name: 'Teste', hostPinHash: 'sem-pin' });
  httpServer.listen(0); // porta livre qualquer
  await once(httpServer, 'listening');
});

after(async () => {
  for (const client of clients) client.close();
  await server.close();
  await db.delete(rooms).where(eq(rooms.slug, roomSlug));
  await db.$client.end();
});

async function join() {
  const { port } = httpServer.address() as AddressInfo;
  const client = connect(`http://localhost:${port}`, { transports: ['websocket'] });
  clients.push(client);
  const state = receive<RoomStateEvent>(client, 'room:state');
  client.emit('room:join', { roomSlug });
  await state;
  return client;
}

const receive = <T>(client: Socket, event: string) =>
  new Promise<T>((resolve) => client.once(event, resolve));

test('a música adicionada chega a todos da sala', { timeout: 5000 }, async () => {
  const [ana, bia] = [await join(), await join()];
  const seen = receive<RoomStateEvent>(bia, 'room:state');

  ana.emit('queue:add', { roomSlug, youtubeUrlOrId: 'video-00001', userToken: tokenFor('Ana') });

  assert.equal((await seen).currentTrack?.addedBy, 'Ana');
});

test('o erro chega só a quem pediu', { timeout: 5000 }, async () => {
  const [ana, bia] = [await join(), await join()];
  let biaGotError = false;
  bia.on('error:notification', () => (biaGotError = true));
  const error = receive<ErrorNotification>(ana, 'error:notification');

  ana.emit('queue:add', { roomSlug, youtubeUrlOrId: 'video-00001', userToken: tokenFor('Ana') });

  assert.equal((await error).code, 'DUPLICATE_TRACK');
  assert.equal(biaGotError, false);
});

test('payload inválido não derruba o servidor', { timeout: 5000 }, async () => {
  const ana = await join();

  for (const payload of [undefined, 'texto', { roomSlug }]) {
    const error = receive<ErrorNotification>(ana, 'error:notification');
    ana.emit('queue:add', payload);
    assert.equal((await error).code, 'VALIDATION_ERROR');
  }
});

test('confirma a quem pediu se a música entrou', { timeout: 5000 }, async () => {
  const ana = await join();
  const add = (youtubeUrlOrId: string) =>
    ana.emitWithAck('queue:add', { roomSlug, youtubeUrlOrId, userToken: tokenFor('Dani') });

  assert.equal(await add('video-00002'), true);
  assert.equal(await add('video-00002'), false);
});

test('sem um token válido nada entra, e o nome enviado é ignorado', { timeout: 5000 }, async () => {
  const ana = await join();
  const hostToken = jwt.sign({ roomId: randomUUID() }, env.JWT_SECRET);

  for (const userToken of ['inventado', hostToken]) {
    const error = receive<ErrorNotification>(ana, 'error:notification');
    ana.emit('queue:add', { roomSlug, youtubeUrlOrId: 'video-00003', userToken });
    assert.equal((await error).code, 'UNAUTHORIZED_USER');
  }

  const seen = receive<RoomStateEvent>(ana, 'room:state');
  const payload = {
    roomSlug,
    youtubeUrlOrId: 'video-00003',
    userToken: tokenFor('Eva'),
    addedBy: 'Outra pessoa',
  };
  ana.emit('queue:add', payload, () => {});
  const { queue } = await seen;
  assert.equal(queue.find((track) => track.youtubeVideoId === 'video-00003')?.addedBy, 'Eva');
});

test('barra uma rajada de eventos', { timeout: 5000 }, async () => {
  const ana = await join(); // o room:join conta como 1 dos 10
  const codes: string[] = [];
  ana.on('error:notification', (error: ErrorNotification) => codes.push(error.code));

  const results = await Promise.all(
    Array.from({ length: 12 }, () => ana.emitWithAck('queue:add', {})),
  );

  assert.equal(results.filter((ok) => ok === false).length, 12);
  assert.equal(codes.filter((code) => code === 'VALIDATION_ERROR').length, 9);
  assert.equal(codes.filter((code) => code === 'RATE_LIMITED').length, 3);
});

// Teste de integração: precisa do Postgres no ar. O YouTube é simulado.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, beforeEach, mock, test } from 'node:test';
import type { RoomStateEvent } from '@pula-essa/shared';
import { roomStateEventSchema } from '@pula-essa/shared';
import { eq, like } from 'drizzle-orm';
import { db } from '../../config/database.js';
import { rooms } from '../../db/schema.js';
import { hashPin } from '../../shared/pin.js';
import { authenticateHost } from '../rooms/room.service.js';
import { addTrack, getRoomState, playNext, removeTrack } from './queue.service.js';

const PREFIX = `teste-${randomUUID()}`;
const video = (n: number) => `video-0000${n}`;

let roomSlug: string;
let hostToken: string;

mock.method(globalThis, 'fetch', async () =>
  Response.json({ title: 'Música', thumbnail_url: 'https://example.com/t.jpg' }),
);

// cada teste ganha uma sala vazia
beforeEach(async () => {
  roomSlug = `${PREFIX}-${randomUUID().slice(0, 8)}`;
  await db.insert(rooms).values({ slug: roomSlug, name: 'Teste', hostPinHash: hashPin('1234') });
  ({ token: hostToken } = await authenticateHost({ roomSlug, pin: '1234' }));
});

after(async () => {
  await db.delete(rooms).where(like(rooms.slug, `${PREFIX}%`));
  await db.$client.end();
});

const add = (n: number, addedBy = 'Ana') =>
  addTrack({ roomSlug, youtubeUrlOrId: video(n), addedBy });
const next = (state: RoomStateEvent, reason: 'ENDED' | 'SKIPPED' = 'ENDED') =>
  playNext({ roomSlug, hostToken, reason, itemId: state.currentTrack!.id });
const ids = (state: RoomStateEvent) => state.queue.map((track) => track.youtubeVideoId);

test('a primeira música toca na hora e as outras esperam em ordem', async () => {
  await add(1);
  await add(2);
  const state = await add(3);

  assert.equal(state.currentTrack?.youtubeVideoId, video(1));
  assert.deepEqual(ids(state), [video(2), video(3)]);
  roomStateEventSchema.parse(state); // respeita o contrato
});

test('recusa duplicata, mesmo em pedidos simultâneos', async () => {
  const results = await Promise.allSettled([add(1, 'Ana'), add(1, 'Bia'), add(1, 'Caio')]);

  assert.equal(results.filter((r) => r.status === 'fulfilled').length, 1);
  await assert.rejects(add(1), { code: 'DUPLICATE_TRACK' });
  assert.equal((await getRoomState(roomSlug)).queue.length, 0);
});

test('limita 3 músicas na espera por pessoa', async () => {
  for (const n of [1, 2, 3, 4]) await add(n); // a 1ª está tocando e não conta

  await assert.rejects(add(5, 'ANA'), { code: 'USER_LIMIT_REACHED' });
  await add(5, 'Bia');
});

test('avançar ignora aviso repetido da mesma faixa', async () => {
  await add(1);
  await add(2);
  const before = await add(3);

  await next(before);
  const state = await next(before, 'SKIPPED'); // repetido

  assert.equal(state.currentTrack?.youtubeVideoId, video(2));
  assert.deepEqual(ids(state), [video(3)]);
});

test('a fila termina vazia e a música pode voltar depois', async () => {
  const ended = await next(await add(1));
  assert.equal(ended.currentTrack, null);

  assert.equal((await add(1)).currentTrack?.youtubeVideoId, video(1));
});

test('remover a faixa atual inicia a próxima', async () => {
  await add(1);
  const state = await add(2);

  const after = await removeTrack({ roomSlug, hostToken, itemId: state.currentTrack!.id });

  assert.equal(after.currentTrack?.youtubeVideoId, video(2));
});

test('só o host avança ou remove', async () => {
  const state = await add(1);
  const itemId = state.currentTrack!.id;
  const expected = { code: 'UNAUTHORIZED_HOST' };

  await assert.rejects(playNext({ roomSlug, hostToken: 'x', itemId, reason: 'ENDED' }), expected);
  await assert.rejects(removeTrack({ roomSlug, hostToken: 'x', itemId }), expected);
});

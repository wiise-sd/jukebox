// Teste de integração: precisa do Postgres no ar e das migrações aplicadas.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, before, test } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';
import { eq } from 'drizzle-orm';
import { db } from '../../config/database.js';
import { rooms } from '../../db/schema.js';
import { queueRepository as repo } from './queue.repository.js';

let roomId: string;

// sala descartável, para não mexer na fila de verdade
before(async () => {
  const [room] = await db
    .insert(rooms)
    .values({ slug: `teste-${randomUUID()}`, name: 'Teste', hostPinHash: 'sem-pin' })
    .returning();
  roomId = room!.id;
});

after(async () => {
  await db.delete(rooms).where(eq(rooms.id, roomId)); // os itens saem em cascata
  await db.$client.end();
});

function add(videoId: string) {
  return repo.withRoomLock(roomId, async (tx) => {
    const position = await repo.nextPosition(tx, roomId);
    // alarga a janela entre ler e gravar; sem a trava, o teste falha
    await sleep(50);
    return repo.insert(tx, {
      roomId,
      youtubeVideoId: videoId,
      title: videoId,
      thumbnailUrl: 'https://example.com/t.jpg',
      addedBy: 'teste',
      position,
    });
  });
}

test('inserções simultâneas não repetem a posição', async () => {
  await Promise.all(Array.from({ length: 5 }, (_, i) => add(`video-0000${i}`)));

  const items = await repo.listActive(db, roomId);
  assert.deepEqual(
    items.map((item) => item.position),
    [1, 2, 3, 4, 5],
  );
});

test('item finalizado sai da lista ativa e a posição não é reaproveitada', async () => {
  const [first] = await repo.listActive(db, roomId);
  await repo.setStatus(db, roomId, first!.id, 'PLAYED');

  const items = await repo.listActive(db, roomId);
  assert.equal(items.length, 4);
  assert.equal(await repo.nextPosition(db, roomId), 6);
});

import { and, asc, eq, inArray, max, sql } from 'drizzle-orm';
import { db } from '../../config/database.js';
import { queueItems, rooms, type NewQueueItem, type QueueItem } from '../../db/schema.js';

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];
/** Conexão normal ou transação: as consultas funcionam nas duas. */
export type Executor = typeof db | Transaction;

const ACTIVE: QueueItem['status'][] = ['PLAYING', 'QUEUED'];

export const queueRepository = {
  /**
   * Executa `work` em uma transação que trava a linha da sala.
   * Duas alterações na mesma fila passam a acontecer uma de cada vez.
   */
  withRoomLock<T>(roomId: string, work: (tx: Transaction) => Promise<T>): Promise<T> {
    return db.transaction(async (tx) => {
      await tx.select({ id: rooms.id }).from(rooms).where(eq(rooms.id, roomId)).for('update');
      return work(tx);
    });
  },

  /** Faixa tocando e faixas na espera, em ordem de chegada. */
  listActive(executor: Executor, roomId: string): Promise<QueueItem[]> {
    return executor
      .select()
      .from(queueItems)
      .where(and(eq(queueItems.roomId, roomId), inArray(queueItems.status, ACTIVE)))
      .orderBy(asc(queueItems.position));
  },

  /** Posição para o próximo item, contando também o que já tocou. */
  async nextPosition(executor: Executor, roomId: string): Promise<number> {
    const [row] = await executor
      .select({ last: max(queueItems.position) })
      .from(queueItems)
      .where(eq(queueItems.roomId, roomId));
    return (row?.last ?? 0) + 1;
  },

  async insert(executor: Executor, item: NewQueueItem): Promise<QueueItem> {
    const [created] = await executor.insert(queueItems).values(item).returning();
    return created!;
  },

  /** Muda o status de um item da sala. Ao sair da fila, registra o horário. */
  async setStatus(
    executor: Executor,
    roomId: string,
    itemId: string,
    status: QueueItem['status'],
  ): Promise<void> {
    const finished = status === 'PLAYED' || status === 'SKIPPED';
    await executor
      .update(queueItems)
      .set({ status, ...(finished && { playedAt: sql`now()` }) })
      .where(and(eq(queueItems.roomId, roomId), eq(queueItems.id, itemId)));
  },
};

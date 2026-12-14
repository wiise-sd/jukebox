import type {
  ClientToServerEvents,
  ErrorNotification,
  RoomStateEvent,
  ServerToClientEvents,
} from '@jukebox/shared';
import type { Server, Socket } from 'socket.io';
import { ZodError } from 'zod';
import { AppError } from '../../shared/errors/AppError.js';
import { logger } from '../../shared/logger.js';
import {
  playerNextPayloadSchema,
  queueAddPayloadSchema,
  queueRemovePayloadSchema,
  roomJoinPayloadSchema,
} from './queue.schema.js';
import { addTrack, getRoomState, playNext, removeTrack } from './queue.service.js';

export type AppServer = Server<ClientToServerEvents, ServerToClientEvents>;
type AppSocket = Socket<ClientToServerEvents, ServerToClientEvents>;

export function registerQueueHandlers(io: AppServer, socket: AppSocket): void {
  /** Envia o estado novo para todos da sala. */
  const broadcast = (state: RoomStateEvent) => {
    io.to(state.roomSlug).emit('room:state', state);
  };

  /** Um erro vira aviso só para quem pediu; nada escapa e derruba o processo. */
  const handle =
    (work: (payload: unknown) => Promise<void>) => async (payload: unknown, ack?: unknown) => {
      let ok = true;
      try {
        await work(payload);
      } catch (error) {
        ok = false;
        socket.emit('error:notification', toNotification(error));
      }
      // vem do cliente e pode faltar: conferir antes de chamar
      if (typeof ack === 'function') ack(ok);
    };

  socket.on(
    'room:join',
    handle(async (payload) => {
      const { roomSlug } = roomJoinPayloadSchema.parse(payload);
      const state = await getRoomState(roomSlug);
      await socket.join(state.roomSlug);
      // lê de novo já dentro da sala, para não perder uma mudança feita no meio
      socket.emit('room:state', await getRoomState(roomSlug));
    }),
  );

  socket.on(
    'queue:add',
    handle(async (payload) => broadcast(await addTrack(queueAddPayloadSchema.parse(payload)))),
  );
  socket.on(
    'player:next',
    handle(async (payload) => broadcast(await playNext(playerNextPayloadSchema.parse(payload)))),
  );
  socket.on(
    'queue:remove',
    handle(async (payload) =>
      broadcast(await removeTrack(queueRemovePayloadSchema.parse(payload))),
    ),
  );
}

function toNotification(error: unknown): ErrorNotification {
  if (error instanceof AppError) return { code: error.code, message: error.message };
  if (error instanceof ZodError) {
    return { code: 'VALIDATION_ERROR', message: error.issues[0]?.message ?? 'Dados inválidos' };
  }
  logger.error(error);
  return { code: 'INTERNAL_ERROR', message: 'Erro interno' };
}

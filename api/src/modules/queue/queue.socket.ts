import type {
  ClientToServerEvents,
  ErrorNotification,
  RoomStateEvent,
  ServerToClientEvents,
} from '@pula-essa/shared';
import type { Server, Socket } from 'socket.io';
import { ZodError } from 'zod';
import { env } from '../../config/env.js';
import { AppError } from '../../shared/errors/AppError.js';
import { logger } from '../../shared/logger.js';
import { clientIp, createLimiter } from '../../shared/socketLimit.js';
import { readUserToken } from '../users/user.service.js';
import {
  playerNextPayloadSchema,
  queueAddPayloadSchema,
  queueRemovePayloadSchema,
  roomJoinPayloadSchema,
  voteSkipPayloadSchema,
} from './queue.schema.js';
import { addTrack, getRoomState, playNext, removeTrack, voteSkip } from './queue.service.js';
import * as skipVotes from './skipVotes.js';

export type AppServer = Server<ClientToServerEvents, ServerToClientEvents>;
type AppSocket = Socket<ClientToServerEvents, ServerToClientEvents>;

// por conexão: segura rajadas de um aparelho
const allowSocket = createLimiter({ limit: 10, windowMs: 10_000 });
// por IP: segura quem reconecta para zerar a contagem. Folgado porque, atrás do
// proxy do Vite, todos os aparelhos chegam com o mesmo IP
const allowIp = createLimiter({ limit: 120, windowMs: 60_000 });

export function registerQueueHandlers(io: AppServer, socket: AppSocket): void {
  const ip = clientIp(socket.handshake, env.TRUST_PROXY);

  /** Envia o estado novo para todos da sala. */
  const broadcast = (state: RoomStateEvent) => {
    io.to(state.roomSlug).emit('room:state', state);
  };

  // uma conexão é uma pessoa só: vale a do primeiro room:join com token
  let presence: { roomSlug: string; userId: string } | undefined;
  socket.on('disconnect', () => {
    if (presence) skipVotes.leave(presence.roomSlug, presence.userId);
  });

  /** Um erro vira aviso só para quem pediu; nada escapa e derruba o processo. */
  const handle =
    (work: (payload: unknown) => Promise<void>) => async (payload: unknown, ack?: unknown) => {
      let ok = true;
      try {
        // antes de qualquer trabalho: barrar não pode custar banco nem YouTube
        if (!allowSocket(socket.id) || !allowIp(ip)) {
          throw new AppError('Muitos pedidos. Aguarde alguns segundos.', 429, 'RATE_LIMITED');
        }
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
      const { roomSlug, userToken } = roomJoinPayloadSchema.parse(payload);
      const state = await getRoomState(roomSlug);
      await socket.join(state.roomSlug);

      // token ruim não impede de assistir; o erro aparece quando a pessoa tentar agir
      const user = userToken ? readUserToken(userToken) : null;
      // se caiu durante a espera, o disconnect já passou e ela ficaria presa na sala
      const arrived = !!user && !presence && socket.connected;
      if (arrived) {
        presence = { roomSlug: state.roomSlug, userId: user.id };
        skipVotes.enter(presence.roomSlug, presence.userId);
      }

      // lê de novo já dentro da sala, para não perder uma mudança feita no meio
      const fresh = await getRoomState(roomSlug);
      // chegou alguém: o número de votos necessários pode ter mudado para todos
      if (arrived) broadcast(fresh);
      else socket.emit('room:state', fresh);
    }),
  );

  socket.on(
    'queue:add',
    handle(async (payload) => {
      const { userToken, ...track } = queueAddPayloadSchema.parse(payload);
      const { nickname, avatar } = requireUser(userToken);
      broadcast(await addTrack({ ...track, addedBy: nickname, addedByAvatar: avatar }));
    }),
  );
  socket.on(
    'vote:skip',
    handle(async (payload) => {
      const { userToken, ...vote } = voteSkipPayloadSchema.parse(payload);
      const { id } = requireUser(userToken);
      // a presença registrada tem de ser a desta conexão, e não a de outra da mesma conta
      if (presence?.userId !== id || presence.roomSlug !== vote.roomSlug) {
        throw new AppError('Entre na sala antes de votar', 409, 'VALIDATION_ERROR');
      }
      broadcast(await voteSkip({ ...vote, userId: id }));
    }),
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

function requireUser(token: string) {
  const user = readUserToken(token);
  if (!user) {
    throw new AppError('Sua sessão acabou. Entre novamente.', 401, 'UNAUTHORIZED_USER');
  }
  return user;
}

function toNotification(error: unknown): ErrorNotification {
  if (error instanceof AppError) return { code: error.code, message: error.message };
  if (error instanceof ZodError) {
    return { code: 'VALIDATION_ERROR', message: error.issues[0]?.message ?? 'Dados inválidos' };
  }
  logger.error(error);
  return { code: 'INTERNAL_ERROR', message: 'Erro interno' };
}

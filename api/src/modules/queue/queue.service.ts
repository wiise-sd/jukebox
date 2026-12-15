import type {
  PlayerNextPayload,
  QueueRemovePayload,
  RoomStateEvent,
  TrackDto,
} from '@pula-essa/shared';
import { db } from '../../config/database.js';
import type { QueueItem, Room } from '../../db/schema.js';
import { AppError } from '../../shared/errors/AppError.js';
import { roomRepository } from '../rooms/room.repository.js';
import { isHostOfRoom } from '../rooms/room.service.js';
import { resolveVideo } from '../youtube/youtube.service.js';
import { queueRepository as repo, type Executor } from './queue.repository.js';
import * as skipVotes from './skipVotes.js';

export const MAX_PENDING_PER_USER = 3;

export async function getRoomState(roomSlug: string): Promise<RoomStateEvent> {
  const room = await findRoom(roomSlug);
  return buildState(db, room);
}

interface NewTrack {
  roomSlug: string;
  youtubeUrlOrId: string;
  addedBy: string; // apelido de quem está logado
  addedByAvatar?: string;
}

export async function addTrack({
  roomSlug,
  youtubeUrlOrId,
  addedBy,
  addedByAvatar,
}: NewTrack): Promise<RoomStateEvent> {
  const room = await findRoom(roomSlug);
  // a chamada ao YouTube fica fora da trava: ninguém espera pela rede de outra pessoa
  const video = await resolveVideo(youtubeUrlOrId);

  return repo.withRoomLock(room.id, async (tx) => {
    const items = await repo.listActive(tx, room.id);

    if (items.some((item) => item.youtubeVideoId === video.youtubeVideoId)) {
      throw new AppError('Essa música já está na fila', 409, 'DUPLICATE_TRACK');
    }

    const user = addedBy.toLowerCase();
    const pending = items.filter(
      (item) => item.status === 'QUEUED' && item.addedBy.toLowerCase() === user,
    );
    if (pending.length >= MAX_PENDING_PER_USER) {
      throw new AppError(
        `Você já tem ${MAX_PENDING_PER_USER} músicas na espera`,
        409,
        'USER_LIMIT_REACHED',
      );
    }

    await repo.insert(tx, {
      ...video,
      roomId: room.id,
      addedBy,
      addedByAvatar,
      position: await repo.nextPosition(tx, room.id),
    });
    await startIfIdle(tx, room.id);
    return buildState(tx, room);
  });
}

export async function playNext({
  roomSlug,
  hostToken,
  itemId,
  reason,
}: PlayerNextPayload): Promise<RoomStateEvent> {
  const room = await findRoomAsHost(roomSlug, hostToken);

  return repo.withRoomLock(room.id, async (tx) => {
    const items = await repo.listActive(tx, room.id);
    const current = items.find((item) => item.status === 'PLAYING');

    // aviso atrasado ou repetido: a faixa já mudou, não há o que fazer
    if (current?.id === itemId) {
      await repo.setStatus(tx, room.id, itemId, reason === 'ENDED' ? 'PLAYED' : 'SKIPPED');
      await startIfIdle(tx, room.id);
    }
    return buildState(tx, room);
  });
}

export async function voteSkip({
  roomSlug,
  itemId,
  userId,
}: {
  roomSlug: string;
  itemId: string;
  userId: string;
}): Promise<RoomStateEvent> {
  const room = await findRoom(roomSlug);
  if (!skipVotes.isPresent(room.slug, userId)) {
    throw new AppError('Entre na sala antes de votar', 409, 'VALIDATION_ERROR');
  }

  return repo.withRoomLock(room.id, async (tx) => {
    const items = await repo.listActive(tx, room.id);
    const current = items.find((item) => item.status === 'PLAYING');

    // voto atrasado: a música já mudou
    if (current?.id === itemId) {
      skipVotes.addVote(room.slug, itemId, userId);
      const { votes, needed } = skipVotes.tally(room.slug, itemId);
      if (votes >= needed) {
        await repo.setStatus(tx, room.id, itemId, 'SKIPPED');
        await startIfIdle(tx, room.id);
      }
    }
    return buildState(tx, room);
  });
}

export async function removeTrack({
  roomSlug,
  hostToken,
  itemId,
}: QueueRemovePayload): Promise<RoomStateEvent> {
  const room = await findRoomAsHost(roomSlug, hostToken);

  return repo.withRoomLock(room.id, async (tx) => {
    const items = await repo.listActive(tx, room.id);
    if (!items.some((item) => item.id === itemId)) {
      throw new AppError('Música não está na fila', 404, 'VALIDATION_ERROR');
    }

    await repo.setStatus(tx, room.id, itemId, 'SKIPPED');
    await startIfIdle(tx, room.id);
    return buildState(tx, room);
  });
}

async function findRoom(slug: string): Promise<Room> {
  const room = await roomRepository.findBySlug(slug);
  if (!room) throw new AppError('Sala não encontrada', 404, 'VALIDATION_ERROR');
  return room;
}

async function findRoomAsHost(slug: string, hostToken: string): Promise<Room> {
  const room = await findRoom(slug);
  if (!isHostOfRoom(hostToken, room.id)) {
    throw new AppError('Apenas o host pode fazer isso', 401, 'UNAUTHORIZED_HOST');
  }
  return room;
}

/** Se nada está tocando, a primeira faixa da espera começa. */
async function startIfIdle(executor: Executor, roomId: string): Promise<void> {
  const items = await repo.listActive(executor, roomId);
  if (items.some((item) => item.status === 'PLAYING')) return;

  const [next] = items;
  if (next) await repo.setStatus(executor, roomId, next.id, 'PLAYING');
}

async function buildState(executor: Executor, room: Room): Promise<RoomStateEvent> {
  const items = await repo.listActive(executor, room.id);
  const current = items.find((item) => item.status === 'PLAYING');

  return {
    roomSlug: room.slug,
    roomName: room.name,
    currentTrack: current ? toDto(current) : null,
    queue: items.filter((item) => item.status === 'QUEUED').map(toDto),
    skipVote: current ? skipVotes.tally(room.slug, current.id) : null,
  };
}

// só o que os clientes precisam ver; datas viram texto para viajar no JSON
function toDto(item: QueueItem): TrackDto {
  const { id, youtubeVideoId, title, thumbnailUrl, addedBy, addedByAvatar } = item;
  const { status, position, createdAt } = item;
  return {
    id,
    youtubeVideoId,
    title,
    thumbnailUrl,
    addedBy,
    addedByAvatar,
    status,
    position,
    createdAt: createdAt.toISOString(),
  };
}

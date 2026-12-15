import { z } from 'zod';

// --- Payloads Cliente -> Servidor ---

export const roomJoinPayloadSchema = z.object({
  roomSlug: z.string().trim().min(1).max(64).default('principal'),
  nickname: z.string().trim().min(2).max(40).optional(),
  hostToken: z.string().optional(),
});

export const queueAddPayloadSchema = z.object({
  roomSlug: z.string().trim().min(1).max(64).default('principal'),
  youtubeUrlOrId: z.string().trim().min(11, 'Informe um link ou ID valido do YouTube'),
  // o nome não vem mais do cliente: o servidor lê do token
  userToken: z.string({ error: 'Entre com seu apelido' }).min(1, 'Entre com seu apelido'),
});

export const playerNextPayloadSchema = z.object({
  roomSlug: z.string().trim().min(1).max(64).default('principal'),
  hostToken: z.string().min(1),
  itemId: z.string().uuid(), // faixa que o host está encerrando
  reason: z.enum(['ENDED', 'SKIPPED', 'EMBED_ERROR']).default('ENDED'),
});

export const queueRemovePayloadSchema = z.object({
  roomSlug: z.string().trim().min(1).max(64).default('principal'),
  itemId: z.string().uuid(),
  hostToken: z.string().min(1),
});

// --- Payloads Servidor -> Cliente ---

export const trackDtoSchema = z.object({
  id: z.string().uuid(),
  youtubeVideoId: z.string().length(11),
  title: z.string(),
  thumbnailUrl: z.string().url(),
  addedBy: z.string(),
  status: z.enum(['QUEUED', 'PLAYING', 'PLAYED', 'SKIPPED']),
  position: z.number().int(),
  createdAt: z.string().datetime(),
});

export const roomStateEventSchema = z.object({
  roomSlug: z.string(),
  roomName: z.string(),
  currentTrack: trackDtoSchema.nullable(),
  queue: z.array(trackDtoSchema),
});

export const errorNotificationSchema = z.object({
  code: z.enum([
    'VALIDATION_ERROR',
    'DUPLICATE_TRACK',
    'USER_LIMIT_REACHED',
    'INVALID_YOUTUBE_VIDEO',
    'UNAUTHORIZED_HOST',
    'UNAUTHORIZED_USER',
    'RATE_LIMITED',
    'INTERNAL_ERROR',
  ]),
  message: z.string(),
});

// --- Tipos Inferidos ---

export type RoomJoinPayload = z.infer<typeof roomJoinPayloadSchema>;
export type QueueAddPayload = z.infer<typeof queueAddPayloadSchema>;
export type PlayerNextPayload = z.infer<typeof playerNextPayloadSchema>;
export type QueueRemovePayload = z.infer<typeof queueRemovePayloadSchema>;
export type TrackDto = z.infer<typeof trackDtoSchema>;
export type RoomStateEvent = z.infer<typeof roomStateEventSchema>;
export type ErrorNotification = z.infer<typeof errorNotificationSchema>;

// --- Tipagem nativa do Socket.io ---

export interface ClientToServerEvents {
  'room:join': (payload: RoomJoinPayload) => void;
  'queue:add': (payload: QueueAddPayload, ack: (ok: boolean) => void) => void;
  'player:next': (payload: PlayerNextPayload) => void;
  'queue:remove': (payload: QueueRemovePayload) => void;
}

export interface ServerToClientEvents {
  'room:state': (state: RoomStateEvent) => void;
  'error:notification': (error: ErrorNotification) => void;
}
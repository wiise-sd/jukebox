import { z } from 'zod';
import { AVATARS } from '../avatars.js';

// POST /rooms/auth-host
export const authHostRequestSchema = z.object({
  roomSlug: z.string().trim().min(1).max(64).default('principal'),
  pin: z.string().trim().min(4, 'PIN deve ter no minimo 4 caracteres').max(12),
});

export const authHostResponseSchema = z.object({
  token: z.string(),
  room: z.object({
    id: z.string().uuid(),
    slug: z.string(),
    name: z.string(),
  }),
});

// POST /users/login
export const nicknameSchema = z
  .string()
  // "José" digitado de dois jeitos, ou com espaços sobrando, é o mesmo apelido
  .overwrite((value) => value.normalize('NFC').replace(/\s+/g, ' ').trim())
  .min(2, 'Apelido deve ter no mínimo 2 caracteres')
  .max(40, 'Apelido deve ter no máximo 40 caracteres');

export const userLoginRequestSchema = z.object({
  nickname: nicknameSchema,
  // o cadastro cria PINs de 4; o login aceita até 8 por causa de contas anteriores
  pin: z.string().regex(/^\d{4,8}$/, 'PIN inválido'),
});

// POST /users/register
export const userRegisterRequestSchema = z.object({
  nickname: nicknameSchema,
  pin: z.string().regex(/^\d{4}$/, 'PIN deve ter 4 números'),
  avatar: z.enum(AVATARS),
});

export const userSessionResponseSchema = z.object({
  token: z.string(),
  user: z.object({ id: z.string().uuid(), nickname: z.string(), avatar: z.string() }),
});

// GET /youtube/search?q=...
export const youtubeSearchQuerySchema = z.object({
  q: z.string().trim().min(2, 'Digite pelo menos 2 caracteres').max(100),
});

export const youtubeSearchResultSchema = z.object({
  videoId: z.string().length(11),
  title: z.string(),
  channelTitle: z.string(),
  thumbnailUrl: z.string().url(),
});

export const youtubeSearchResponseSchema = z.object({
  results: z.array(youtubeSearchResultSchema),
  cached: z.boolean(),
});

export type AuthHostRequest = z.infer<typeof authHostRequestSchema>;
export type AuthHostResponse = z.infer<typeof authHostResponseSchema>;
export type UserLoginRequest = z.infer<typeof userLoginRequestSchema>;
export type UserRegisterRequest = z.infer<typeof userRegisterRequestSchema>;
export type UserSessionResponse = z.infer<typeof userSessionResponseSchema>;
export type YouTubeSearchResult = z.infer<typeof youtubeSearchResultSchema>;
export type YouTubeSearchResponse = z.infer<typeof youtubeSearchResponseSchema>;
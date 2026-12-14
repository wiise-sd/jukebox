import { z } from 'zod';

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
export type YouTubeSearchResult = z.infer<typeof youtubeSearchResultSchema>;
export type YouTubeSearchResponse = z.infer<typeof youtubeSearchResponseSchema>;
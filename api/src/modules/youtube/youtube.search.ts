import type { YouTubeSearchResponse } from '@pula-essa/shared';
import { env } from '../../config/env.js';
import { AppError } from '../../shared/errors/AppError.js';
import { searchCache } from './youtube.cache.js';
import { searchVideos } from './youtube.client.js';

export async function searchWithCache(query: string): Promise<YouTubeSearchResponse> {
  // "Queen  Live" e "queen live" são a mesma busca
  const key = query.trim().toLowerCase().replace(/\s+/g, ' ');

  const hit = searchCache.get(key);
  if (hit) return { results: hit, cached: true };

  if (!env.YOUTUBE_API) {
    throw new AppError('Busca não configurada. Cole o link do vídeo.', 503);
  }

  const results = await searchVideos(key, env.YOUTUBE_API);
  searchCache.set(key, results);
  return { results, cached: false };
}

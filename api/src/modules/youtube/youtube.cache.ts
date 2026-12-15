import type { YouTubeSearchResult } from '@pula-essa/shared';
import { LRUCache } from 'lru-cache';

// guarda até 200 buscas por 6 horas; quando enche, sai a menos usada
export const searchCache = new LRUCache<string, YouTubeSearchResult[]>({
  max: 200,
  ttl: 6 * 60 * 60 * 1000,
});

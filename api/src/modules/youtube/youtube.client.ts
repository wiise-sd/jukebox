import type { YouTubeSearchResult } from '@pula-essa/shared';
import { z } from 'zod';
import { AppError } from '../../shared/errors/AppError.js';

const OEMBED_URL = 'https://www.youtube.com/oembed';
const SEARCH_URL = 'https://www.googleapis.com/youtube/v3/search';
const SEARCH_LIMIT = 8;
const TIMEOUT_MS = 5000;
const TITLE_MAX_LENGTH = 255; // limite da coluna queue_items.title

// status que indicam problema com o vídeo pedido, e não com o YouTube
const UNAVAILABLE_STATUS = new Set([400, 401, 403, 404]);

const oEmbedSchema = z.object({
  title: z.string().min(1),
  thumbnail_url: z.url(),
});

export interface VideoInfo {
  title: string;
  thumbnailUrl: string;
}

/** Busca título e thumbnail pelo oEmbed, que não exige chave nem consome cota. */
export async function fetchVideoInfo(videoId: string): Promise<VideoInfo> {
  const query = new URLSearchParams({
    url: `https://www.youtube.com/watch?v=${videoId}`,
    format: 'json',
  });

  let response: Response;
  let body: unknown;
  try {
    response = await fetch(`${OEMBED_URL}?${query}`, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    body = response.ok ? await response.json() : undefined;
  } catch {
    // rede, timeout ou corpo que não é JSON
    throw youtubeUnavailable();
  }

  if (UNAVAILABLE_STATUS.has(response.status)) {
    throw new AppError('Vídeo não encontrado ou indisponível', 422, 'INVALID_YOUTUBE_VIDEO');
  }

  const parsed = oEmbedSchema.safeParse(body);
  if (!parsed.success) throw youtubeUnavailable();

  return {
    title: parsed.data.title.slice(0, TITLE_MAX_LENGTH),
    thumbnailUrl: parsed.data.thumbnail_url,
  };
}

function youtubeUnavailable() {
  return new AppError('Não foi possível consultar o YouTube. Tente novamente.', 502);
}

const searchSchema = z.object({
  items: z.array(
    z.object({
      id: z.object({ videoId: z.string().length(11) }),
      snippet: z.object({
        title: z.string(),
        channelTitle: z.string(),
        thumbnails: z.object({ medium: z.object({ url: z.url() }) }),
      }),
    }),
  ),
});

/** Busca por texto na Data API v3. Cada chamada custa 100 unidades da cota diária. */
export async function searchVideos(query: string, apiKey: string): Promise<YouTubeSearchResult[]> {
  const params = new URLSearchParams({
    part: 'snippet',
    type: 'video',
    videoEmbeddable: 'true', // não oferece o que o player não conseguiria tocar
    maxResults: String(SEARCH_LIMIT),
    q: query,
  });

  let response: Response;
  let body: unknown;
  try {
    response = await fetch(`${SEARCH_URL}?${params}`, {
      // a chave vai no cabeçalho para não aparecer em logs de URL
      headers: { 'X-Goog-Api-Key': apiKey },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    body = response.ok ? await response.json() : undefined;
  } catch {
    throw youtubeUnavailable();
  }

  // 403 é a resposta para cota esgotada ou chave recusada
  if (response.status === 403) {
    throw new AppError('Busca indisponível no momento. Cole o link do vídeo.', 503);
  }

  const parsed = searchSchema.safeParse(body);
  if (!parsed.success) throw youtubeUnavailable();

  return parsed.data.items.map(({ id, snippet }) => ({
    videoId: id.videoId,
    title: decodeEntities(snippet.title),
    channelTitle: decodeEntities(snippet.channelTitle),
    thumbnailUrl: snippet.thumbnails.medium.url,
  }));
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" };

// a busca devolve os textos com entidades HTML ("Don&#39;t"); o React mostraria cru
function decodeEntities(text: string): string {
  return text.replace(/&(amp|lt|gt|quot|#39);/g, (_match, name: string) => ENTITIES[name]!);
}

import { z } from 'zod';
import { AppError } from '../../shared/errors/AppError.js';

const OEMBED_URL = 'https://www.youtube.com/oembed';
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

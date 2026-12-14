import { AppError } from '../../shared/errors/AppError.js';
import { fetchVideoInfo } from './youtube.client.js';

const VIDEO_ID = /^[\w-]{11}$/;

const YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'music.youtube.com',
]);

/** Extrai o ID de um link do YouTube ou de um ID solto. Retorna null se não reconhecer. */
export function extractVideoId(input: string): string | null {
  const text = input.trim();
  if (VIDEO_ID.test(text)) return text;

  // links colados sem protocolo ("youtu.be/...") não são aceitos pelo parser de URL
  const hasProtocol = /^[a-z][a-z\d+.-]*:\/\//i.test(text);
  const url = URL.parse(hasProtocol ? text : `https://${text}`);
  if (!url || (url.protocol !== 'https:' && url.protocol !== 'http:')) return null;

  const id = readIdFromUrl(url);
  return id && VIDEO_ID.test(id) ? id : null;
}

function readIdFromUrl({ hostname, pathname, searchParams }: URL): string | null | undefined {
  // youtu.be/<id>
  if (hostname === 'youtu.be') return pathname.split('/')[1];

  if (!YOUTUBE_HOSTS.has(hostname)) return null;

  // youtube.com/watch?v=<id>
  if (pathname === '/watch') return searchParams.get('v');

  // youtube.com/{shorts,embed,live}/<id>
  const [, kind, id] = pathname.split('/');
  return kind === 'shorts' || kind === 'embed' || kind === 'live' ? id : null;
}

/** Transforma o que o usuário colou em um vídeo pronto para entrar na fila. */
export async function resolveVideo(input: string) {
  const youtubeVideoId = extractVideoId(input);
  if (!youtubeVideoId) throw new AppError('Link ou ID do YouTube inválido', 422, 'INVALID_YOUTUBE_VIDEO');

  const info = await fetchVideoInfo(youtubeVideoId);
  return { youtubeVideoId, ...info };
}

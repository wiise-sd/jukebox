import type { YouTubeSearchResponse } from '@pula-essa/shared';

export async function searchYouTube(query: string): Promise<YouTubeSearchResponse> {
  const response = await fetch(`/api/youtube/search?${new URLSearchParams({ q: query })}`).catch(
    () => {
      throw new Error('Sem conexão com o servidor');
    },
  );

  if (response.ok) return response.json();
  if (response.status === 429) throw new Error('Muitas buscas. Aguarde um minuto.');

  const body = (await response.json().catch(() => null)) as { message?: string } | null;
  throw new Error(body?.message ?? 'Não foi possível buscar. Tente novamente.');
}

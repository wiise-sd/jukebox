import type { YouTubeSearchResult } from '@jukebox/shared';
import { useState, type FormEvent } from 'react';
import { searchYouTube } from '../services/youtube';

interface Props {
  /** Sem nome preenchido não dá para adicionar. */
  canAdd: boolean;
  onAdd: (videoId: string) => Promise<boolean>;
}

export function SearchBar({ canAdd, onAdd }: Props) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<YouTubeSearchResult[] | null>(null);
  const [error, setError] = useState('');
  const [searching, setSearching] = useState(false);
  const [addingId, setAddingId] = useState<string | null>(null);

  // sem autocomplete: só busca quando a pessoa pede, para poupar cota
  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (searching || query.trim().length < 2) return;

    setSearching(true);
    setError('');
    try {
      setResults((await searchYouTube(query.trim())).results);
    } catch (cause) {
      setResults(null);
      setError(cause instanceof Error ? cause.message : 'Erro inesperado');
    } finally {
      setSearching(false);
    }
  }

  async function handleAdd(videoId: string) {
    setAddingId(videoId);
    // deu certo: fecha os resultados para a fila voltar a aparecer
    if (await onAdd(videoId)) {
      setResults(null);
      setQuery('');
    }
    setAddingId(null);
  }

  return (
    <div className="flex flex-col gap-3">
      <form role="search" onSubmit={handleSubmit} className="flex gap-2">
        <input
          type="search"
          aria-label="Buscar música"
          placeholder="Nome da música ou artista"
          enterKeyHint="search"
          maxLength={100}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="field min-w-0 flex-1"
        />
        <button type="submit" disabled={searching || query.trim().length < 2} className="btn-primary">
          {searching ? '…' : 'Buscar'}
        </button>
      </form>

      {error && (
        <p role="alert" className="text-sm text-beat">
          {error}
        </p>
      )}
      {results?.length === 0 && <p className="text-sm text-muted">Nada encontrado.</p>}

      {results && results.length > 0 && (
        <ul className="flex max-h-96 flex-col gap-2 overflow-y-auto">
          {results.map((video) => (
            <li key={video.videoId} className="flex items-center gap-3 rounded-xl bg-white/5 p-2">
              <img
                src={video.thumbnailUrl}
                alt=""
                className="aspect-video w-20 shrink-0 rounded-lg object-cover"
              />
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 text-sm leading-snug font-medium break-words">
                  {video.title}
                </p>
                <p className="truncate text-xs text-muted">{video.channelTitle}</p>
              </div>
              <button
                type="button"
                disabled={!canAdd || addingId !== null}
                onClick={() => handleAdd(video.videoId)}
                aria-label={`Adicionar ${video.title}`}
                className="btn-ghost shrink-0 disabled:opacity-40"
              >
                {addingId === video.videoId ? '…' : '+'}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

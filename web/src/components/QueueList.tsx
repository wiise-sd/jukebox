import type { TrackDto } from '@pula-essa/shared';

interface Props {
  tracks: TrackDto[];
  /** Sem esta função (tela do convidado), o botão de remover não aparece. */
  onRemove?: (itemId: string) => void;
}

export function QueueList({ tracks, onRemove }: Props) {
  if (tracks.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-white/15 p-6 text-center text-muted">
        A fila está vazia.
      </p>
    );
  }

  return (
    <ol className="flex flex-col gap-2">
      {tracks.map((track, index) => (
        <li key={track.id} className="flex items-center gap-3 rounded-xl bg-white/5 p-2">
          <span className="w-6 shrink-0 text-center font-display text-sm text-muted">
            {index + 1}
          </span>
          <img
            src={track.thumbnailUrl}
            alt=""
            className="aspect-video w-20 shrink-0 rounded-lg object-cover"
          />
          <div className="min-w-0 flex-1">
            <p className="line-clamp-2 text-sm leading-snug font-medium break-words">
              {track.title}
            </p>
            <p className="truncate text-xs text-muted">por {track.addedByAvatar} {track.addedBy}</p>
          </div>
          {onRemove && (
            <button
              type="button"
              onClick={() => onRemove(track.id)}
              aria-label={`Remover ${track.title}`}
              className="grid size-11 shrink-0 place-items-center rounded-lg text-muted hover:bg-beat/15 hover:text-beat"
            >
              <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          )}
        </li>
      ))}
    </ol>
  );
}

import type { TrackDto } from '@jukebox/shared';

interface Props {
  tracks: TrackDto[];
  /** Sem esta função (tela do convidado), o botão de remover não aparece. */
  onRemove?: (itemId: string) => void;
}

export function QueueList({ tracks, onRemove }: Props) {
  if (tracks.length === 0) return <p className="text-neutral-400">A fila está vazia.</p>;

  return (
    <ol className="flex flex-col gap-2">
      {tracks.map((track) => (
        <li key={track.id} className="flex items-center gap-3 rounded bg-neutral-900 p-2">
          <img src={track.thumbnailUrl} alt="" className="h-12 w-20 rounded object-cover" />
          <div className="min-w-0 flex-1">
            <p className="truncate">{track.title}</p>
            <p className="text-sm text-neutral-400">por {track.addedBy}</p>
          </div>
          {onRemove && (
            <button type="button" onClick={() => onRemove(track.id)} className="text-red-400">
              Remover
            </button>
          )}
        </li>
      ))}
    </ol>
  );
}

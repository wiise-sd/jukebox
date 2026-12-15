import type { TrackDto } from '@pula-essa/shared';
import type { ReactNode } from 'react';
import { Equalizer } from './Equalizer';

interface Props {
  track: TrackDto | null;
  /** Aparece abaixo da música, enquanto há uma tocando. */
  children?: ReactNode;
}

export function NowPlaying({ track, children }: Props) {
  return (
    <section aria-label="Tocando agora" className="panel overflow-hidden">
      {track && (
        <img src={track.thumbnailUrl} alt="" className="aspect-video w-full object-cover" />
      )}
      <div className="flex flex-col gap-1 p-4">
        <div className="flex items-center justify-between">
          <h2 className="section-title">Tocando agora</h2>
          <Equalizer active={track !== null} />
        </div>
        {track ? (
          <>
            <p className="text-lg leading-snug font-bold break-words">{track.title}</p>
            <p className="text-sm text-muted">por {track.addedByAvatar} {track.addedBy}</p>
            {children}
          </>
        ) : (
          <p className="text-muted">Nada tocando. Escolha a primeira música!</p>
        )}
      </div>
    </section>
  );
}

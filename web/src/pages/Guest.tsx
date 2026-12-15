import { AddTrackForm } from '../components/AddTrackForm';
import { AppHeader } from '../components/AppHeader';
import { NowPlaying } from '../components/NowPlaying';
import { QueueList } from '../components/QueueList';
import { useRoomSocket } from '../hooks/useRoomSocket';

export function Guest() {
  const { state, connected, error, addTrack } = useRoomSocket();
  const current = state?.currentTrack ?? null;
  const queue = state?.queue ?? [];

  return (
    <main className="mx-auto flex max-w-md flex-col gap-5 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] lg:max-w-5xl lg:p-8">
      <AppHeader playing={current !== null} connected={connected} />

      {/* uma coluna no celular; duas em telas largas */}
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 lg:grid-cols-2">
        <div className="flex flex-col gap-5">
          <NowPlaying track={current} />
          <section className="panel flex flex-col gap-3 p-4">
            <h2 className="section-title">Adicionar música</h2>
            <AddTrackForm onAdd={addTrack} />
            {error && (
              <p role="alert" className="text-sm text-beat">
                {error.message}
              </p>
            )}
          </section>
        </div>

        <section className="panel flex flex-col gap-3 p-4">
          <h2 className="section-title">
            Próximas <span className="text-muted">({queue.length})</span>
          </h2>
          <QueueList tracks={queue} />
        </section>
      </div>
    </main>
  );
}

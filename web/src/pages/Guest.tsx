import { AddTrackForm } from '../components/AddTrackForm';
import { QueueList } from '../components/QueueList';
import { useRoomSocket } from '../hooks/useRoomSocket';

export function Guest() {
  const { state, connected, error, addTrack } = useRoomSocket();
  const current = state?.currentTrack;

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-6 bg-neutral-950 p-4 text-neutral-50">
      <header>
        <h1 className="text-2xl font-bold">Jukebox</h1>
        {!connected && <p className="text-amber-400">Conectando…</p>}
      </header>

      <section aria-label="Tocando agora" className="rounded bg-neutral-900 p-3">
        <p className="text-sm text-neutral-400">Tocando agora</p>
        {current ? (
          <p>
            <span className="font-bold">{current.title}</span>
            <span className="text-neutral-400"> · por {current.addedBy}</span>
          </p>
        ) : (
          <p>Nada tocando.</p>
        )}
      </section>

      <AddTrackForm onAdd={addTrack} />
      {error && (
        <p role="alert" className="text-red-400">
          {error.message}
        </p>
      )}

      <section className="flex flex-col gap-2">
        <h2 className="font-bold">Próximas</h2>
        <QueueList tracks={state?.queue ?? []} />
      </section>
    </main>
  );
}

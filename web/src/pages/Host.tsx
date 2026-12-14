import { useRoomSocket } from '../hooks/useRoomSocket';

export function Host() {
  const { state, connected, error } = useRoomSocket();

  return (
    <main className="min-h-dvh bg-neutral-950 p-4 text-neutral-50">
      <h1 className="text-2xl font-bold">Jukebox — Player (Host)</h1>
      <p className="text-neutral-400">{connected ? 'Conectado' : 'Conectando…'}</p>
      {error && <p className="text-red-400">{error.message}</p>}
      {state && (
        <p>
          {state.currentTrack ? `Tocando: ${state.currentTrack.title}` : 'Nada tocando'} ·{' '}
          {state.queue.length} na espera
        </p>
      )}
    </main>
  );
}

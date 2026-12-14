import { useCallback, useEffect, useState } from 'react';
import type { PlayerNextPayload } from '@jukebox/shared';
import { GuestQrCode } from '../components/GuestQrCode';
import { PinForm } from '../components/PinForm';
import { QueueList } from '../components/QueueList';
import { YouTubePlayer } from '../components/YouTubePlayer';
import { useHostAuth } from '../hooks/useHostAuth';
import { useRoomSocket } from '../hooks/useRoomSocket';

export function Host() {
  const { token, login, logout } = useHostAuth();

  return (
    <main className="min-h-dvh bg-neutral-950 p-4 text-neutral-50">
      <h1 className="mb-4 text-2xl font-bold">Jukebox — Player (Host)</h1>
      {token ? <HostPanel token={token} onLogout={logout} /> : <PinForm onSubmit={login} />}
    </main>
  );
}

// componente separado: o socket só conecta depois do login
function HostPanel({ token, onLogout }: { token: string; onLogout: () => void }) {
  const { state, connected, error, playNext, removeTrack } = useRoomSocket();
  // o navegador só libera som automático depois de um clique na página
  const [started, setStarted] = useState(false);
  const current = state?.currentTrack ?? null;

  // a API recusou o token (vencido ou segredo trocado): volta para o PIN
  useEffect(() => {
    if (error?.code === 'UNAUTHORIZED_HOST') onLogout();
  }, [error, onLogout]);

  const finish = useCallback(
    (itemId: string, reason: PlayerNextPayload['reason']) => playNext(token, itemId, reason),
    [playNext, token],
  );

  return (
    <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
      <section className="flex flex-col gap-3">
        {started ? (
          <YouTubePlayer track={current} onFinish={finish} />
        ) : (
          <button
            type="button"
            onClick={() => setStarted(true)}
            className="aspect-video w-full rounded bg-emerald-600 text-2xl font-bold"
          >
            ▶ Iniciar Player
          </button>
        )}

        {current ? (
          <div className="flex items-center justify-between gap-3">
            <p>
              <span className="font-bold">{current.title}</span>
              <span className="text-neutral-400"> · por {current.addedBy}</span>
            </p>
            <button
              type="button"
              onClick={() => finish(current.id, 'SKIPPED')}
              className="rounded bg-neutral-800 px-4 py-2"
            >
              Pular
            </button>
          </div>
        ) : (
          <p className="text-neutral-400">Nada tocando.</p>
        )}
        {error && <p className="text-red-400">{error.message}</p>}
      </section>

      <aside className="flex flex-col gap-4">
        <p className="text-neutral-400">{connected ? 'Conectado' : 'Conectando…'}</p>
        <QueueList tracks={state?.queue ?? []} onRemove={(itemId) => removeTrack(token, itemId)} />
        <GuestQrCode />
        <button type="button" onClick={onLogout} className="self-start underline">
          Sair
        </button>
      </aside>
    </div>
  );
}

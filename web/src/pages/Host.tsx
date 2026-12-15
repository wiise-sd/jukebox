import { useCallback, useEffect, useState } from 'react';
import type { PlayerNextPayload } from '@pula-essa/shared';
import { AppHeader } from '../components/AppHeader';
import { Equalizer } from '../components/Equalizer';
import { GuestQrCode } from '../components/GuestQrCode';
import { PinForm } from '../components/PinForm';
import { QueueList } from '../components/QueueList';
import { YouTubePlayer } from '../components/YouTubePlayer';
import { useHostAuth } from '../hooks/useHostAuth';
import { useRoomSocket } from '../hooks/useRoomSocket';

export function Host() {
  const { token, login, logout } = useHostAuth();

  return (
    <main className="mx-auto flex max-w-[110rem] flex-col gap-5 p-4 lg:p-8">
      {token ? (
        <HostPanel token={token} onLogout={logout} />
      ) : (
        <>
          <AppHeader />
          <PinForm onSubmit={login} />
        </>
      )}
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

  const queue = state?.queue ?? [];

  return (
    <>
      <AppHeader playing={current !== null} connected={connected}>
        <button type="button" onClick={onLogout} className="btn-ghost text-sm">
          Sair
        </button>
      </AppHeader>

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <section className="flex flex-col gap-4">
          {started ? (
            <YouTubePlayer track={current} onFinish={finish} />
          ) : (
            <button
              type="button"
              onClick={() => setStarted(true)}
              className="panel group flex aspect-video w-full flex-col items-center justify-center gap-4 hover:border-neon"
            >
              <span className="grid size-20 place-items-center rounded-full bg-linear-to-br from-neon via-pulse to-beat text-base shadow-[0_0_40px] shadow-pulse/50 transition group-hover:scale-105 motion-reduce:transform-none">
                <svg viewBox="0 0 24 24" className="ml-1 size-9 text-[#070714]" fill="currentColor">
                  <path d="M7 4l13 8-13 8z" />
                </svg>
              </span>
              <span className="font-display text-xl sm:text-2xl">Iniciar Player</span>
            </button>
          )}

          <div className="panel flex flex-wrap items-center gap-4 p-4">
            <Equalizer active={current !== null} className="h-10" />
            {current ? (
              <>
                <div className="min-w-0 flex-1 basis-48">
                  <h2 className="section-title">Tocando agora</h2>
                  <p className="text-lg leading-snug font-bold break-words 2xl:text-2xl">
                    {current.title}
                  </p>
                  <p className="text-sm text-muted">por {current.addedByAvatar} {current.addedBy}</p>
                </div>
                {!!state?.skipVote?.votes && (
                  <p role="status" className="text-sm text-muted">
                    Votos para pular: {state.skipVote.votes} de {state.skipVote.needed}
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => finish(current.id, 'SKIPPED')}
                  className="btn-ghost flex items-center gap-2"
                >
                  Pular
                  <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4" fill="currentColor">
                    <path d="M5 5l10 7-10 7zM16 5h3v14h-3z" />
                  </svg>
                </button>
              </>
            ) : (
              <p className="text-muted">Nada tocando.</p>
            )}
          </div>
          {error && (
            <p role="alert" className="text-beat">
              {error.message}
            </p>
          )}
        </section>

        <aside className="flex flex-col gap-5">
          <section className="panel flex flex-col gap-3 p-4">
            <h2 className="section-title">
              Próximas <span className="text-muted">({queue.length})</span>
            </h2>
            <div className="lg:max-h-[36vh] lg:overflow-y-auto">
              <QueueList tracks={queue} onRemove={(itemId) => removeTrack(token, itemId)} />
            </div>
          </section>
          <GuestQrCode />
        </aside>
      </div>
    </>
  );
}

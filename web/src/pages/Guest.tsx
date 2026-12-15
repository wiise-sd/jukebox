import { useCallback, useEffect, useState } from 'react';
import { AddTrackForm } from '../components/AddTrackForm';
import { AppHeader } from '../components/AppHeader';
import { Equalizer } from '../components/Equalizer';
import { LoginForm } from '../components/LoginForm';
import { NowPlaying } from '../components/NowPlaying';
import { QueueList } from '../components/QueueList';
import { SearchBar } from '../components/SearchBar';
import { SkipVoteButton } from '../components/SkipVoteButton';
import { useRoomSocket } from '../hooks/useRoomSocket';
import { useUserAuth } from '../hooks/useUserAuth';

export function Guest() {
  const { session, login, register, logout } = useUserAuth();
  // motivo de ter voltado para a entrada sem a pessoa pedir
  const [notice, setNotice] = useState('');

  const expire = useCallback(
    (message: string) => {
      setNotice(message);
      logout();
    },
    [logout],
  );

  if (session) {
    return (
      <GuestRoom
        session={session}
        onExpired={expire}
        onLogout={() => {
          setNotice('');
          logout();
        }}
      />
    );
  }

  return (
    <main className="grid min-h-dvh place-items-center p-4">
      <section className="panel animate-rise flex w-full max-w-sm flex-col gap-5 p-6 shadow-[0_0_80px_-30px] shadow-pulse">
        <div className="flex flex-col items-center gap-3 text-center">
          <Equalizer active className="h-10" />
          <h1 className="bg-linear-to-r from-neon via-pulse to-beat bg-clip-text font-display text-4xl text-transparent">
            Pula Essa
          </h1>
          <p className="text-sm text-muted">Escolha as músicas da festa</p>
        </div>
        {notice && (
          <p role="alert" className="text-center text-sm text-beat">
            {notice}
          </p>
        )}
        <LoginForm onLogin={login} onRegister={register} />
      </section>
    </main>
  );
}

interface RoomProps {
  session: { token: string; nickname: string; avatar?: string };
  onExpired: (message: string) => void;
  onLogout: () => void;
}

// componente separado: o socket só conecta depois do login
function GuestRoom({ session, onExpired, onLogout }: RoomProps) {
  const { state, connected, error, addTrack, voteSkip } = useRoomSocket(session.token);
  const current = state?.currentTrack ?? null;
  const queue = state?.queue ?? [];
  const [added, setAdded] = useState(false);

  // a API recusou o token (vencido ou segredo trocado): volta para a entrada
  useEffect(() => {
    if (error?.code === 'UNAUTHORIZED_USER') onExpired(error.message);
  }, [error, onExpired]);

  async function add(linkOrId: string) {
    setAdded(false);
    const ok = await addTrack(linkOrId, session.token);
    setAdded(ok);
    return ok;
  }

  return (
    <main className="mx-auto flex max-w-md flex-col gap-5 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] lg:max-w-5xl lg:p-8">
      <AppHeader playing={current !== null} connected={connected} />

      {/* uma coluna no celular; duas em telas largas */}
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 lg:grid-cols-2">
        <div className="flex flex-col gap-5">
          <NowPlaying track={current}>
            {current && state?.skipVote && (
              // a key zera o "Você votou" quando a música muda
              <SkipVoteButton
                key={current.id}
                {...state.skipVote}
                disabled={!connected}
                onVote={() => voteSkip(current.id, session.token)}
              />
            )}
          </NowPlaying>
          <section className="panel flex flex-col gap-3 p-4">
            <h2 className="section-title">Adicionar música</h2>
            <div className="flex items-center justify-between gap-2">
              <p className="min-w-0 truncate text-sm text-muted">
                Você entrou como{' '}
                <strong>
                  {session.avatar} {session.nickname}
                </strong>
              </p>
              <button type="button" onClick={onLogout} className="btn-ghost shrink-0 text-sm">
                Sair
              </button>
            </div>
            <SearchBar onAdd={add} />
            <p className="text-center text-xs text-muted">ou cole um link</p>
            <AddTrackForm onAdd={add} />
            {added && (
              <p role="status" className="text-sm text-emerald-400">
                Música adicionada!
              </p>
            )}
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

import { useEffect } from 'react';
import { PinForm } from '../components/PinForm';
import { useHostAuth } from '../hooks/useHostAuth';
import { useRoomSocket } from '../hooks/useRoomSocket';

export function Host() {
  const { token, login, logout } = useHostAuth();

  return (
    <main className="min-h-dvh bg-neutral-950 p-4 text-neutral-50">
      <h1 className="text-2xl font-bold">Jukebox — Player (Host)</h1>
      {token ? <HostPanel onLogout={logout} /> : <PinForm onSubmit={login} />}
    </main>
  );
}

// componente separado: o socket só conecta depois do login
function HostPanel({ onLogout }: { onLogout: () => void }) {
  const { state, connected, error } = useRoomSocket();

  // a API recusou o token (vencido ou segredo trocado): volta para o PIN
  useEffect(() => {
    if (error?.code === 'UNAUTHORIZED_HOST') onLogout();
  }, [error, onLogout]);

  return (
    <>
      <p className="text-neutral-400">{connected ? 'Conectado' : 'Conectando…'}</p>
      {error && <p className="text-red-400">{error.message}</p>}
      {state && (
        <p>
          {state.currentTrack ? `Tocando: ${state.currentTrack.title}` : 'Nada tocando'} ·{' '}
          {state.queue.length} na espera
        </p>
      )}
      <button type="button" onClick={onLogout} className="mt-6 underline">
        Sair
      </button>
    </>
  );
}

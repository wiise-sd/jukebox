import { useState } from 'react';
import { AddTrackForm } from '../components/AddTrackForm';
import { AppHeader } from '../components/AppHeader';
import { NowPlaying } from '../components/NowPlaying';
import { QueueList } from '../components/QueueList';
import { SearchBar } from '../components/SearchBar';
import { useRoomSocket } from '../hooks/useRoomSocket';

const NAME_KEY = 'jukebox:nickname';

export function Guest() {
  const { state, connected, error, addTrack } = useRoomSocket();
  const current = state?.currentTrack ?? null;
  const queue = state?.queue ?? [];

  const [name, setName] = useState(() => localStorage.getItem(NAME_KEY) ?? '');
  const [added, setAdded] = useState(false);
  const canAdd = name.trim().length >= 2;

  async function add(linkOrId: string) {
    setAdded(false);
    localStorage.setItem(NAME_KEY, name.trim());
    const ok = await addTrack(linkOrId, name.trim());
    setAdded(ok);
    return ok;
  }

  return (
    <main className="mx-auto flex max-w-md flex-col gap-5 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] lg:max-w-5xl lg:p-8">
      <AppHeader playing={current !== null} connected={connected} />

      {/* uma coluna no celular; duas em telas largas */}
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 lg:grid-cols-2">
        <div className="flex flex-col gap-5">
          <NowPlaying track={current} />
          <section className="panel flex flex-col gap-3 p-4">
            <h2 className="section-title">Adicionar música</h2>
            <input
              aria-label="Seu nome"
              placeholder="Seu nome"
              autoComplete="nickname"
              maxLength={40}
              value={name}
              onChange={(event) => setName(event.target.value)}
              className="field"
            />
            {!canAdd && <p className="text-sm text-muted">Informe seu nome para adicionar.</p>}
            <SearchBar canAdd={canAdd} onAdd={add} />
            <p className="text-center text-xs text-muted">ou cole um link</p>
            <AddTrackForm canAdd={canAdd} onAdd={add} />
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

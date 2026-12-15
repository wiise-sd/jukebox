import type { ReactNode } from 'react';
import { Equalizer } from './Equalizer';

interface Props {
  playing?: boolean;
  /** Sem valor, o indicador de conexão não aparece (tela de PIN). */
  connected?: boolean;
  children?: ReactNode;
}

export function AppHeader({ playing = false, connected, children }: Props) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <Equalizer active={playing} className="h-7" />
        <h1 className="bg-linear-to-r from-neon via-pulse to-beat bg-clip-text font-display text-2xl text-transparent sm:text-3xl">
          Pula Essa
        </h1>
      </div>

      <div className="flex items-center gap-3">
        {connected !== undefined && (
          <p role="status" className="panel flex items-center gap-2 px-3 py-1.5 text-sm">
            <span
              className={`size-2 rounded-full ${
                connected ? 'bg-emerald-400 shadow-[0_0_8px] shadow-emerald-400' : 'bg-amber-400'
              }`}
            />
            {connected ? 'Conectado' : 'Conectando…'}
          </p>
        )}
        {children}
      </div>
    </header>
  );
}

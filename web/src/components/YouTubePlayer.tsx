import type { PlayerNextPayload, TrackDto } from '@pula-essa/shared';
import { useEffect, useRef, useState } from 'react';

declare global {
  interface Window {
    onYouTubeIframeAPIReady?: () => void;
  }
}

let apiPromise: Promise<void> | undefined;

/** Carrega o script da IFrame API uma única vez. */
function loadYouTubeApi(): Promise<void> {
  apiPromise ??= new Promise((resolve, reject) => {
    // o script chama esta função global quando termina de carregar
    window.onYouTubeIframeAPIReady = () => resolve();
    const script = document.createElement('script');
    script.src = 'https://www.youtube.com/iframe_api';
    script.onerror = () => {
      apiPromise = undefined; // permite tentar de novo
      script.remove();
      reject(new Error('Falha ao carregar o player do YouTube'));
    };
    document.head.append(script);
  });
  return apiPromise;
}

interface Props {
  track: TrackDto | null;
  onFinish: (itemId: string, reason: PlayerNextPayload['reason']) => void;
}

export function YouTubePlayer({ track, onFinish }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [player, setPlayer] = useState<YT.Player | null>(null);
  const [failed, setFailed] = useState(false);

  // os eventos do player são registrados uma vez só: leem os valores atuais por refs
  const loadedIdRef = useRef<string | null>(null);
  const onFinishRef = useRef(onFinish);
  useEffect(() => {
    onFinishRef.current = onFinish;
  }, [onFinish]);

  useEffect(() => {
    let cancelled = false;
    let created: YT.Player | undefined;
    const container = containerRef.current!;

    const report = (reason: PlayerNextPayload['reason']) => {
      if (loadedIdRef.current) onFinishRef.current(loadedIdRef.current, reason);
    };

    loadYouTubeApi().then(
      () => {
        if (cancelled) return;
        // a API troca este elemento por um iframe, por isso ele não é do React
        const mount = document.createElement('div');
        container.append(mount);
        created = new YT.Player(mount, {
          width: '100%',
          height: '100%',
          playerVars: { autoplay: 1, rel: 0 },
          events: {
            onReady: () => setPlayer(created!),
            onStateChange: (event) => {
              if (event.data === YT.PlayerState.ENDED) report('ENDED');
            },
            // vídeo removido ou que não permite incorporação: não trava a fila
            onError: () => report('EMBED_ERROR'),
          },
        });
      },
      () => setFailed(true),
    );

    return () => {
      cancelled = true;
      created?.destroy();
      container.replaceChildren();
      loadedIdRef.current = null;
      setPlayer(null);
    };
  }, []);

  // depende do id, e não do objeto: um room:state novo não reinicia a música
  const itemId = track?.id;
  const videoId = track?.youtubeVideoId;
  useEffect(() => {
    if (!player) return;
    loadedIdRef.current = itemId ?? null;
    if (videoId) player.loadVideoById(videoId);
    else player.stopVideo();
  }, [player, itemId, videoId]);

  if (failed) {
    return <p role="alert" className="panel p-6 text-center text-beat">Não foi possível carregar o player. Recarregue a página.</p>;
  }
  return <div ref={containerRef} className="aspect-video w-full overflow-hidden rounded-2xl bg-black shadow-[0_0_60px_-15px] shadow-pulse/60" />;
}

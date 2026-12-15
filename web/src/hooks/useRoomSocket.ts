import type {
  ClientToServerEvents,
  ErrorNotification,
  PlayerNextPayload,
  RoomStateEvent,
  ServerToClientEvents,
} from '@jukebox/shared';
import { useCallback, useEffect, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';

type RoomSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

const ADD_TIMEOUT_MS = 10_000;

/** Mantém a conexão com a sala e o estado atual da fila. */
export function useRoomSocket(roomSlug = 'principal') {
  const socketRef = useRef<RoomSocket | null>(null);
  const [state, setState] = useState<RoomStateEvent | null>(null);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState<ErrorNotification | null>(null);

  useEffect(() => {
    // sem URL: conecta na própria origem, e o proxy (Vite ou Nginx) repassa à API
    const socket: RoomSocket = io();
    socketRef.current = socket;

    socket.on('connect', () => {
      setConnected(true);
      // também roda a cada reconexão: o servidor esquece as salas de quem caiu
      socket.emit('room:join', { roomSlug });
    });
    socket.on('disconnect', () => setConnected(false));
    socket.on('room:state', setState);
    socket.on('error:notification', setError);

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [roomSlug]);

  /** Resolve `true` se a música entrou na fila. */
  const addTrack = useCallback(
    (youtubeUrlOrId: string, userToken: string) =>
      new Promise<boolean>((resolve) => {
        const socket = socketRef.current;
        if (!socket) return resolve(false);

        setError(null);
        socket
          .timeout(ADD_TIMEOUT_MS)
          .emit('queue:add', { roomSlug, youtubeUrlOrId, userToken }, (timedOut, ok) => {
            if (timedOut) {
              setError({ code: 'INTERNAL_ERROR', message: 'Sem resposta do servidor' });
            }
            resolve(!timedOut && ok);
          });
      }),
    [roomSlug],
  );

  const playNext = useCallback(
    (hostToken: string, itemId: string, reason: PlayerNextPayload['reason']) => {
      setError(null);
      socketRef.current?.emit('player:next', { roomSlug, hostToken, itemId, reason });
    },
    [roomSlug],
  );

  const removeTrack = useCallback(
    (hostToken: string, itemId: string) => {
      setError(null);
      socketRef.current?.emit('queue:remove', { roomSlug, hostToken, itemId });
    },
    [roomSlug],
  );

  return { state, connected, error, addTrack, playNext, removeTrack };
}

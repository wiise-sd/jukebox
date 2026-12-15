import type {
  ClientToServerEvents,
  ErrorNotification,
  PlayerNextPayload,
  RoomStateEvent,
  ServerToClientEvents,
} from '@pula-essa/shared';
import { useCallback, useEffect, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';

type RoomSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

const ACK_TIMEOUT_MS = 10_000;

/**
 * Mantém a conexão com a sala e o estado atual da fila.
 * Com o token do convidado, a pessoa conta como presente na votação (o host não passa).
 */
export function useRoomSocket(userToken?: string, roomSlug = 'principal') {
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
      socket.emit('room:join', { roomSlug, userToken });
    });
    socket.on('disconnect', () => setConnected(false));
    socket.on('room:state', setState);
    socket.on('error:notification', setError);

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [roomSlug, userToken]);

  /** Envia um pedido que o servidor confirma; sem resposta a tempo, vira erro. */
  const request = useCallback(
    (send: (socket: RoomSocket, ack: (timedOut: Error | null, ok: boolean) => void) => void) =>
      new Promise<boolean>((resolve) => {
        const socket = socketRef.current;
        if (!socket) return resolve(false);

        setError(null);
        send(socket, (timedOut, ok) => {
          if (timedOut) {
            setError({ code: 'INTERNAL_ERROR', message: 'Sem resposta do servidor' });
          }
          resolve(!timedOut && ok);
        });
      }),
    [],
  );

  /** Resolve `true` se a música entrou na fila. */
  const addTrack = useCallback(
    (youtubeUrlOrId: string, userToken: string) =>
      request((socket, ack) =>
        socket
          .timeout(ACK_TIMEOUT_MS)
          .emit('queue:add', { roomSlug, youtubeUrlOrId, userToken }, ack),
      ),
    [request, roomSlug],
  );

  /** Resolve `true` se o voto foi registrado. */
  const voteSkip = useCallback(
    (itemId: string, userToken: string) =>
      request((socket, ack) =>
        socket.timeout(ACK_TIMEOUT_MS).emit('vote:skip', { roomSlug, itemId, userToken }, ack),
      ),
    [request, roomSlug],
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

  return { state, connected, error, addTrack, voteSkip, playNext, removeTrack };
}

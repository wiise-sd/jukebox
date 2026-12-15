import type { UserRegisterRequest, UserSessionResponse } from '@pula-essa/shared';
import { useCallback, useState } from 'react';
import { isTokenExpired, loginUser, registerUser } from '../services/auth';

const STORAGE_KEY = 'jukebox:user';

interface Session {
  token: string;
  nickname: string;
  avatar?: string; // sessões salvas antes dos avatares não têm
}

function readStoredSession(): Session | null {
  try {
    const session = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as Session | null;
    return session && !isTokenExpired(session.token) ? session : null;
  } catch {
    return null;
  }
}

/** Conta do convidado, guardada no navegador para não pedir o PIN a cada visita. */
export function useUserAuth() {
  const [session, setSession] = useState(readStoredSession);

  const start = useCallback(({ token, user }: UserSessionResponse) => {
    const next = { token, nickname: user.nickname, avatar: user.avatar };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    setSession(next);
  }, []);

  const login = useCallback(
    async (nickname: string, pin: string) => start(await loginUser(nickname, pin)),
    [start],
  );

  const register = useCallback(
    async (nickname: string, pin: string, avatar: UserRegisterRequest['avatar']) =>
      start(await registerUser({ nickname, pin, avatar })),
    [start],
  );

  const logout = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setSession(null);
  }, []);

  return { session, login, register, logout };
}

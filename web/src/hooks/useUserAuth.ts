import { useCallback, useState } from 'react';
import { isTokenExpired, loginUser } from '../services/auth';

const STORAGE_KEY = 'jukebox:user';

interface Session {
  token: string;
  nickname: string;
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

  const login = useCallback(async (nickname: string, pin: string) => {
    const { token, user } = await loginUser(nickname, pin);
    const next = { token, nickname: user.nickname };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    setSession(next);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setSession(null);
  }, []);

  return { session, login, logout };
}

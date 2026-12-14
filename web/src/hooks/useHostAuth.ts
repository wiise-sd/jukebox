import { useCallback, useState } from 'react';
import { authHost, isTokenExpired } from '../services/auth';

const STORAGE_KEY = 'jukebox:host-token';

function readStoredToken(): string | null {
  const token = localStorage.getItem(STORAGE_KEY);
  return token && !isTokenExpired(token) ? token : null;
}

/** Token do host, guardado no navegador para sobreviver a um recarregamento. */
export function useHostAuth() {
  // passando a função (sem chamar), o storage só é lido na primeira renderização
  const [token, setToken] = useState(readStoredToken);

  const login = useCallback(async (pin: string) => {
    const { token } = await authHost(pin);
    localStorage.setItem(STORAGE_KEY, token);
    setToken(token);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setToken(null);
  }, []);

  return { token, login, logout };
}

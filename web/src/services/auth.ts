import type { AuthHostResponse, UserLoginResponse } from '@pula-essa/shared';

export function authHost(pin: string, roomSlug = 'principal'): Promise<AuthHostResponse> {
  return post('/api/rooms/auth-host', { pin, roomSlug });
}

export function loginUser(nickname: string, pin: string): Promise<UserLoginResponse> {
  return post('/api/users/login', { nickname, pin });
}

async function post<T>(url: string, data: unknown): Promise<T> {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  }).catch(() => {
    throw new Error('Sem conexão com o servidor');
  });

  if (response.ok) return response.json();

  // o rate limit responde em texto, não em JSON
  if (response.status === 429) {
    throw new Error('Muitas tentativas. Aguarde alguns minutos.');
  }
  const body = (await response.json().catch(() => null)) as { message?: string } | null;
  throw new Error(body?.message ?? 'Não foi possível entrar. Tente novamente.');
}

/**
 * Lê a validade do JWT para não usar um token vencido.
 * É só conveniência: quem valida a assinatura é a API.
 */
export function isTokenExpired(token: string): boolean {
  try {
    const payload = token.split('.')[1]!.replace(/-/g, '+').replace(/_/g, '/');
    const { exp } = JSON.parse(atob(payload)) as { exp: number };
    return !(exp * 1000 > Date.now());
  } catch {
    return true;
  }
}

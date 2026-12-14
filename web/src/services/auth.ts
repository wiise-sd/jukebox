import type { AuthHostResponse } from '@jukebox/shared';

export async function authHost(pin: string, roomSlug = 'principal'): Promise<AuthHostResponse> {
  const response = await fetch('/api/rooms/auth-host', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ pin, roomSlug }),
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

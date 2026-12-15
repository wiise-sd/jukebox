import { LRUCache } from 'lru-cache';

/**
 * Janela fixa: até `limit` eventos por chave a cada `windowMs`.
 * O LRU descarta chaves antigas, então a memória não cresce sem parar.
 */
export function createLimiter({ limit, windowMs }: { limit: number; windowMs: number }) {
  const windows = new LRUCache<string, { count: number; resetAt: number }>({ max: 5000 });

  /** `true` se o evento pode passar. */
  return (key: string, now = Date.now()): boolean => {
    let current = windows.get(key);
    if (!current || now >= current.resetAt) {
      current = { count: 0, resetAt: now + windowMs };
      windows.set(key, current);
    }
    current.count += 1;
    return current.count <= limit;
  };
}

/**
 * IP do cliente. Atrás de `trustProxy` proxies, vale a entrada do X-Forwarded-For
 * acrescentada pelo mais externo deles; o que vier antes o cliente pode ter inventado.
 */
export function clientIp(
  handshake: { address: string; headers: Record<string, string | string[] | undefined> },
  trustProxy: number,
): string {
  const header = handshake.headers['x-forwarded-for'];
  if (trustProxy === 0 || typeof header !== 'string') return handshake.address;
  return header.split(',').at(-trustProxy)?.trim() || handshake.address;
}

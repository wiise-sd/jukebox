import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

// Formato armazenado: "<salt hex>:<hash scrypt hex>"
export function hashPin(pin: string): string {
  const salt = randomBytes(16);
  return `${salt.toString('hex')}:${scryptSync(pin, salt, 64).toString('hex')}`;
}

export function verifyPin(pin: string, storedHash: string): boolean {
  const [saltHex, hashHex] = storedHash.split(':');
  if (!saltHex || !hashHex) return false;

  const expected = Buffer.from(hashHex, 'hex');
  const actual = scryptSync(pin, Buffer.from(saltHex, 'hex'), 64);
  // timingSafeEqual lança erro se os tamanhos forem diferentes
  return expected.length === actual.length && timingSafeEqual(actual, expected);
}

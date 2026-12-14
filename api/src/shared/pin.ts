import { randomBytes, scryptSync } from 'node:crypto';

// Formato armazenado: "<salt hex>:<hash scrypt hex>"
export function hashPin(pin: string): string {
  const salt = randomBytes(16);
  return `${salt.toString('hex')}:${scryptSync(pin, salt, 64).toString('hex')}`;
}

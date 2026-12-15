import type { AuthHostRequest, AuthHostResponse } from '@pula-essa/shared';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env.js';
import { AppError } from '../../shared/errors/AppError.js';
import { verifyPin } from '../../shared/pin.js';
import { roomRepository } from './room.repository.js';

const TOKEN_TTL = '12h'; // dura um evento inteiro sem pedir o PIN de novo

export async function authenticateHost({
  roomSlug,
  pin,
}: AuthHostRequest): Promise<AuthHostResponse> {
  const room = await roomRepository.findBySlug(roomSlug);

  // mesma resposta para sala inexistente e PIN errado: não revela quais salas existem
  if (!room || !verifyPin(pin, room.hostPinHash)) {
    throw new AppError('PIN inválido', 401);
  }

  const token = jwt.sign({ roomId: room.id }, env.JWT_SECRET, {
    algorithm: 'HS256',
    expiresIn: TOKEN_TTL,
  });

  return { token, room: { id: room.id, slug: room.slug, name: room.name } };
}

/** Diz se o token é válido e foi emitido para esta sala. */
export function isHostOfRoom(token: string, roomId: string): boolean {
  try {
    const payload = jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] });
    return typeof payload === 'object' && payload.roomId === roomId;
  } catch {
    return false;
  }
}

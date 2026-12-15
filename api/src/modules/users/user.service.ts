import type { UserLoginRequest, UserLoginResponse } from '@pula-essa/shared';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env.js';
import { AppError } from '../../shared/errors/AppError.js';
import { hashPin, verifyPin } from '../../shared/pin.js';
import { userRepository } from './user.repository.js';

const TOKEN_TTL = '7d';

/** Entra na conta do apelido; se ele ainda não existe, cria. */
export async function loginUser({ nickname, pin }: UserLoginRequest): Promise<UserLoginResponse> {
  const nicknameKey = nickname.toLowerCase();
  let user = await userRepository.findByKey(nicknameKey);
  let created = false;

  if (!user) {
    user = await userRepository.create({ nickname, nicknameKey, pinHash: hashPin(pin) });
    created = user !== undefined;
    // outra pessoa criou o mesmo apelido neste instante: passa a valer o PIN dela
    user ??= await userRepository.findByKey(nicknameKey);
  }

  if (!user || (!created && !verifyPin(pin, user.pinHash))) {
    throw new AppError('Esse apelido já existe e o PIN não confere', 401);
  }

  const token = jwt.sign({ nickname: user.nickname }, env.JWT_SECRET, {
    algorithm: 'HS256',
    expiresIn: TOKEN_TTL,
    subject: user.id,
  });

  return { token, user: { id: user.id, nickname: user.nickname }, created };
}

/** Quem é o dono do token, ou `null` se ele não serve. O token do host não serve. */
export function readUserToken(token: string): UserLoginResponse['user'] | null {
  try {
    const payload = jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] });
    if (typeof payload !== 'object' || !payload.sub || typeof payload.nickname !== 'string') {
      return null;
    }
    return { id: payload.sub, nickname: payload.nickname };
  } catch {
    return null;
  }
}

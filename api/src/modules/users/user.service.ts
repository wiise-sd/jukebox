import type { UserLoginRequest, UserRegisterRequest, UserSessionResponse } from '@pula-essa/shared';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env.js';
import type { User } from '../../db/schema.js';
import { AppError } from '../../shared/errors/AppError.js';
import { hashPin, verifyPin } from '../../shared/pin.js';
import { userRepository } from './user.repository.js';

const TOKEN_TTL = '7d';

export async function registerUser({
  nickname,
  pin,
  avatar,
}: UserRegisterRequest): Promise<UserSessionResponse> {
  // o banco decide quem chegou primeiro: `undefined` quer dizer que o apelido já existe
  const user = await userRepository.create({
    nickname,
    nicknameKey: nickname.toLowerCase(),
    pinHash: hashPin(pin),
    avatar,
  });
  if (!user) throw new AppError('Esse apelido já está em uso', 409);

  return startSession(user);
}

export async function loginUser({ nickname, pin }: UserLoginRequest): Promise<UserSessionResponse> {
  const user = await userRepository.findByKey(nickname.toLowerCase());
  if (!user || !verifyPin(pin, user.pinHash)) {
    throw new AppError('Apelido ou PIN incorretos', 401);
  }
  return startSession(user);
}

function startSession({ id, nickname, avatar }: User): UserSessionResponse {
  const token = jwt.sign({ nickname, avatar }, env.JWT_SECRET, {
    algorithm: 'HS256',
    expiresIn: TOKEN_TTL,
    subject: id,
  });
  return { token, user: { id, nickname, avatar } };
}

/** Quem é o dono do token, ou `null` se ele não serve. O token do host não serve. */
export function readUserToken(token: string): UserSessionResponse['user'] | null {
  try {
    const payload = jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] });
    if (typeof payload !== 'object' || !payload.sub || typeof payload.nickname !== 'string') {
      return null;
    }
    // tokens emitidos antes dos avatares não têm o campo
    const avatar = typeof payload.avatar === 'string' ? payload.avatar : '🎵';
    return { id: payload.sub, nickname: payload.nickname, avatar };
  } catch {
    return null;
  }
}

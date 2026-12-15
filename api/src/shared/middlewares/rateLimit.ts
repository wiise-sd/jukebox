import { nicknameSchema } from '@pula-essa/shared';
import { ipKeyGenerator, rateLimit } from 'express-rate-limit';

export const apiRateLimit = rateLimit({
  windowMs: 60_000,
  limit: 100,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
});

/** Mais restrito, para a validação do PIN (força bruta). */
export const authRateLimit = rateLimit({
  windowMs: 15 * 60_000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
});

/**
 * Login do convidado. Só as tentativas que falham contam, e por apelido: numa festa
 * vários celulares podem chegar com o mesmo IP, e um não pode bloquear o outro.
 */
export const loginRateLimit = rateLimit({
  windowMs: 15 * 60_000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  keyGenerator: (req) => {
    const parsed = nicknameSchema.safeParse(req.body?.nickname);
    const nickname = parsed.success ? parsed.data.toLowerCase() : '';
    return `${ipKeyGenerator(req.ip ?? '')}:${nickname}`;
  },
});

/** A busca gasta cota do YouTube. */
export const searchRateLimit = rateLimit({
  windowMs: 60_000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
});

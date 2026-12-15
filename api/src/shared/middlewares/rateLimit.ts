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
  message: { message: 'Muitas tentativas. Aguarde alguns minutos.' },
});

/**
 * Criação de contas, para dificultar votos repetidos. Só contam as contas criadas.
 * O limite é por IP e folgado porque, numa festa (ou atrás do proxy do Vite),
 * todos os celulares podem chegar com o mesmo.
 */
export const registerRateLimit = rateLimit({
  windowMs: 60 * 60_000,
  limit: 30,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  skipFailedRequests: true,
  message: { message: 'Muitas contas criadas nesta rede. Tente mais tarde.' },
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
  message: { message: 'Muitas tentativas. Aguarde alguns minutos.' },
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

import type { ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';
import { AppError } from '../errors/AppError.js';
import { logger } from '../logger.js';

export const errorHandler: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) return next(error);

  if (error instanceof AppError) {
    res.status(error.statusCode).json({ message: error.message });
    return;
  }

  if (error instanceof ZodError) {
    res.status(400).json({ message: 'Dados inválidos', issues: error.issues });
    return;
  }

  // erros do express.json() já trazem o status 4xx
  const status: unknown = (error as { status?: unknown }).status;
  if (typeof status === 'number' && status >= 400 && status < 500) {
    res.status(status).json({ message: 'Requisição inválida' });
    return;
  }

  logger.error(error);
  res.status(500).json({ message: 'Erro interno' });
};

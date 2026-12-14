import type { ErrorNotification } from '@jukebox/shared';

export class AppError extends Error {
  constructor(
    message: string,
    readonly statusCode = 400,
    readonly code: ErrorNotification['code'] = 'INTERNAL_ERROR',
  ) {
    super(message);
    this.name = 'AppError';
  }
}

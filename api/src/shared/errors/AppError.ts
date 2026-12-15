import type { ErrorNotification } from '@pula-essa/shared';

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

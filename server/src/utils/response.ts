import type { Response } from 'express';
import type { ApiSuccessResponse } from '@fp-pweb/shared';

export function sendSuccess<T>(
  res: Response,
  data: T,
  statusCode = 200,
  message?: string,
): Response<ApiSuccessResponse<T>> {
  const payload: ApiSuccessResponse<T> = message
    ? { success: true, data, message }
    : { success: true, data };
  return res.status(statusCode).json(payload);
}

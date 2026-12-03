import type { Request, Response } from 'express';
import { getHealthStatus } from '../services/health.service.js';
import { sendSuccess } from '../utils/response.js';

export async function checkHealth(_req: Request, res: Response) {
  const health = await getHealthStatus();
  const statusCode = health.status === 'ok' ? 200 : 503;
  return sendSuccess(res, health, statusCode);
}

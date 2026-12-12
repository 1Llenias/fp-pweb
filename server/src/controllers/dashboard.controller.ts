import type { Request, Response } from 'express';
import { getRingkasan } from '../services/dashboard.service.js';
import { sendSuccess } from '../utils/response.js';

export async function getRingkasanHandler(_req: Request, res: Response) {
  const data = await getRingkasan();
  return sendSuccess(res, data);
}

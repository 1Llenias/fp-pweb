import type { Request, Response } from 'express';
import type { AuthResponse } from '@fp-pweb/shared';
import { getCurrentUser, login, register } from '../services/auth.service.js';
import { sendSuccess } from '../utils/response.js';
import type { AuthenticatedRequest } from '../middlewares/auth.middleware.js';

export async function registerHandler(req: Request, res: Response) {
  const result = await register(req.body);
  return sendSuccess<AuthResponse>(res, result, 201, 'Registrasi berhasil');
}

export async function loginHandler(req: Request, res: Response) {
  const result = await login(req.body);
  return sendSuccess<AuthResponse>(res, result, 200, 'Login berhasil');
}

export async function meHandler(req: Request, res: Response) {
  const { userId } = (req as AuthenticatedRequest).auth;
  const user = await getCurrentUser(userId);
  return sendSuccess(res, user);
}

import type { NextFunction, Request, Response } from 'express';
import type { AuthTokenPayload, Role } from '@fp-pweb/shared';
import { verifyToken } from '../lib/jwt.js';
import { AppError } from '../utils/AppError.js';

export interface AuthenticatedRequest extends Request {
  auth: AuthTokenPayload;
}

function extractToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    return header.slice('Bearer '.length).trim();
  }
  return null;
}

export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const token = extractToken(req);
  if (!token) {
    return next(new AppError(401, 'UNAUTHENTICATED', 'Token autentikasi tidak ditemukan'));
  }
  try {
    const auth = verifyToken(token);
    (req as AuthenticatedRequest).auth = auth;
    return next();
  } catch (error) {
    return next(error);
  }
}

export function requireRole(...roles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const auth = (req as AuthenticatedRequest).auth;
    if (!auth) {
      return next(new AppError(401, 'UNAUTHENTICATED', 'Token autentikasi tidak ditemukan'));
    }
    if (!roles.includes(auth.role)) {
      return next(new AppError(403, 'FORBIDDEN', 'Anda tidak memiliki akses ke resource ini'));
    }
    return next();
  };
}

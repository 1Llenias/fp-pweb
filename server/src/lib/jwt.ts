import jwt from 'jsonwebtoken';
import type { AuthTokenPayload, Role } from '@fp-pweb/shared';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

const expiresIn = env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'];

export function signToken(payload: AuthTokenPayload): string {
  return jwt.sign(payload, env.JWT_SECRET, { expiresIn });
}

export function verifyToken(token: string): AuthTokenPayload {
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET);
    if (typeof decoded === 'string') {
      throw new Error('Unexpected token payload');
    }
    return { userId: String(decoded.userId), role: decoded.role as Role };
  } catch {
    throw new AppError(401, 'INVALID_TOKEN', 'Token tidak valid atau sudah kedaluwarsa');
  }
}

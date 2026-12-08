import type {
  AuthResponse,
  AuthTokenPayload,
  LoginRequest,
  RegisterRequest,
  Role,
  User,
} from '@fp-pweb/shared';
import { prisma } from '../lib/prisma.js';
import { hashPassword, verifyPassword } from '../lib/password.js';
import { signToken } from '../lib/jwt.js';
import { AppError } from '../utils/AppError.js';

interface DbUser {
  id: string;
  name: string;
  email: string;
  password: string;
  role: string;
  createdAt: Date;
  updatedAt: Date;
}

function toPublicUser(user: DbUser): User {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role as Role,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  };
}

function normalizeEmail(email: unknown): string {
  if (typeof email !== 'string' || !email.trim()) {
    throw new AppError(400, 'EMAIL_REQUIRED', 'Email wajib diisi');
  }
  return email.trim().toLowerCase();
}

function normalizePassword(password: unknown): string {
  if (typeof password !== 'string' || password.length < 6) {
    throw new AppError(400, 'WEAK_PASSWORD', 'Password minimal 6 karakter');
  }
  return password;
}

function issueAuthResponse(user: DbUser): AuthResponse {
  const payload: AuthTokenPayload = { userId: user.id, role: user.role as Role };
  const token = signToken(payload);
  return { token, user: toPublicUser(user) };
}

export async function register(input: RegisterRequest): Promise<AuthResponse> {
  const email = normalizeEmail(input?.email);
  const password = normalizePassword(input?.password);
  const name = typeof input?.name === 'string' ? input.name.trim() : '';
  if (!name) {
    throw new AppError(400, 'NAME_REQUIRED', 'Nama wajib diisi');
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    throw new AppError(409, 'EMAIL_TAKEN', 'Email sudah terdaftar');
  }

  const hashed = await hashPassword(password);
  const user = await prisma.user.create({
    data: { name, email, password: hashed, role: 'USER' },
  });

  return issueAuthResponse(user);
}

export async function login(input: LoginRequest): Promise<AuthResponse> {
  const email = normalizeEmail(input?.email);
  const password = typeof input?.password === 'string' ? input.password : '';

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !(await verifyPassword(password, user.password))) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Email atau password salah');
  }

  return issueAuthResponse(user);
}

export async function getCurrentUser(userId: string): Promise<User> {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw new AppError(404, 'USER_NOT_FOUND', 'Pengguna tidak ditemukan');
  }
  return toPublicUser(user);
}

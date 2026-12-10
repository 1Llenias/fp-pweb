import type { Request, Response } from 'express';
import { ErrorCodes, type AuthTokenPayload } from '@fp-pweb/shared';
import type { AuthenticatedRequest } from '../middlewares/auth.middleware.js';
import { AppError } from '../utils/AppError.js';
import { sendSuccess } from '../utils/response.js';
import {
  approvePeminjaman,
  getPeminjaman,
  listPeminjaman,
  rejectPeminjaman,
  returnPeminjaman,
} from '../services/peminjaman.service.js';

function actor(req: Request): AuthTokenPayload {
  return (req as AuthenticatedRequest).auth;
}

function asString(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value : undefined;
}

function asInt(value: unknown): number | undefined {
  const text = asString(value);
  if (!text) return undefined;
  const parsed = Number(text);
  return Number.isInteger(parsed) ? parsed : undefined;
}

function idParam(req: Request): string {
  const raw = idParam(req);
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (!value) {
    throw new AppError(400, ErrorCodes.VALIDATION_ERROR, 'ID pengajuan tidak valid');
  }
  return value;
}

export async function listPeminjamanHandler(req: Request, res: Response) {
  const result = await listPeminjaman({
    search: asString(req.query.search),
    status: asString(req.query.status),
    late: req.query.late === 'true' || req.query.late === '1',
    sortBy: asString(req.query.sortBy),
    sortOrder: asString(req.query.sortOrder),
    page: asInt(req.query.page),
    limit: asInt(req.query.limit),
  });

  return sendSuccess(res, result);
}

export async function detailPeminjamanHandler(req: Request, res: Response) {
  const result = await getPeminjaman(idParam(req), actor(req));
  return sendSuccess(res, result);
}

export async function approvePeminjamanHandler(req: Request, res: Response) {
  const result = await approvePeminjaman(idParam(req), actor(req));
  return sendSuccess(res, result, 200, 'Pengajuan disetujui');
}

export async function rejectPeminjamanHandler(req: Request, res: Response) {
  const alasan = typeof req.body?.alasan === 'string' ? req.body.alasan : '';
  const result = await rejectPeminjaman(idParam(req), actor(req), alasan);
  return sendSuccess(res, result, 200, 'Pengajuan ditolak');
}

export async function returnPeminjamanHandler(req: Request, res: Response) {
  const result = await returnPeminjaman(idParam(req), actor(req));
  return sendSuccess(res, result, 200, 'Pengembalian dicatat');
}

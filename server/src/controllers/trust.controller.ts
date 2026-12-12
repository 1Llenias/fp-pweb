import type { Request, Response } from 'express';
import type { AutoApproveRequest } from '@fp-pweb/shared';
import {
  evaluateAutoApprove,
  listTrustUsers,
  recomputeTrustScore,
  rincianTrust,
} from '../services/trust.service.js';
import { prisma } from '../lib/prisma.js';
import { AppError } from '../utils/AppError.js';
import { ERR } from '../utils/errors.js';
import { sendSuccess } from '../utils/response.js';
import type { AuthenticatedRequest } from '../middlewares/auth.middleware.js';

export async function listTrustHandler(_req: Request, res: Response) {
  return sendSuccess(res, await listTrustUsers());
}

export async function rincianSayaHandler(req: Request, res: Response) {
  const { userId } = (req as AuthenticatedRequest).auth;
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true },
  });
  if (!user) throw new AppError(404, ERR.tidakAda, 'Pengguna tidak ditemukan');
  const rincian = await rincianTrust(prisma, userId);
  return sendSuccess(res, { ...user, trustScore: rincian.skor, rincian });
}

export async function recomputeHandler(req: Request, res: Response) {
  const userId = req.params.userId;
  if (typeof userId !== 'string' || !userId) {
    throw new AppError(400, ERR.validasi, 'Parameter userId tidak valid');
  }
  return sendSuccess(res, await recomputeTrustScore(prisma, userId));
}

export async function evaluateHandler(req: Request, res: Response) {
  const body = req.body as Partial<AutoApproveRequest> | undefined;
  if (!body || typeof body.userId !== 'string' || !Array.isArray(body.items)) {
    throw new AppError(400, ERR.validasi, 'Body harus berisi userId dan items', {
      userId: 'Wajib diisi',
      items: 'Wajib berupa array',
    });
  }
  const items = body.items
    .filter(
      (item): item is { alatId: string; jumlah: number } =>
        typeof item?.alatId === 'string' &&
        Number.isInteger(item?.jumlah) &&
        item.jumlah > 0,
    )
    .map((item) => ({ alatId: item.alatId, jumlah: item.jumlah }));

  return sendSuccess(res, await evaluateAutoApprove(prisma, { userId: body.userId, items }));
}

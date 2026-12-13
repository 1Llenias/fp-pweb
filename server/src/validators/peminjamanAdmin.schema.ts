import type { Request } from 'express';
import { z } from 'zod';
import { StatusPeminjaman } from '@fp-pweb/shared';
import { AppError } from '../utils/AppError.js';
import { ERR } from '../utils/errors.js';

const STATUS_VALUES = Object.values(StatusPeminjaman) as StatusPeminjaman[];
const STATUS_VALID = new Set<string>(STATUS_VALUES);

export interface PeminjamanAdminFilter {
  status?: StatusPeminjaman;
  userId?: string;
}

export function parsePeminjamanAdminFilter(query: Request['query']): PeminjamanAdminFilter {
  const filter: PeminjamanAdminFilter = {};

  if (typeof query.status === 'string' && query.status.trim() !== '') {
    const upper = query.status.trim().toUpperCase();
    if (!STATUS_VALID.has(upper)) {
      throw new AppError(400, ERR.validasi, 'Parameter query tidak valid', {
        status: `Harus salah satu dari: ${STATUS_VALUES.join(', ')}`,
      });
    }
    filter.status = upper as StatusPeminjaman;
  }

  if (typeof query.userId === 'string' && query.userId.trim() !== '') {
    filter.userId = query.userId.trim();
  }

  return filter;
}

export const tolakPeminjamanSchema = z.object({
  alasanTolak: z
    .string({ error: 'Alasan penolakan wajib diisi' })
    .trim()
    .min(5, 'Alasan penolakan minimal 5 karakter')
    .max(500, 'Alasan penolakan maksimal 500 karakter'),
});

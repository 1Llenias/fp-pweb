import type { Request, Response } from 'express';
import type { Peminjaman } from '@fp-pweb/shared';
import type { AuthenticatedRequest } from '../middlewares/auth.middleware.js';
import {
  kembalikanPeminjaman,
  listPeminjamanAdmin,
  PEMINJAMAN_ADMIN_SORTABLE,
  setujuiPeminjaman,
  tolakPeminjaman,
} from '../services/peminjamanAdmin.service.js';
import { parseListQuery } from '../utils/listQuery.js';
import { sendSuccess } from '../utils/response.js';
import { idParam, parseWithSchema } from '../utils/validate.js';
import {
  parsePeminjamanAdminFilter,
  tolakPeminjamanSchema,
} from '../validators/peminjamanAdmin.schema.js';

export async function listPeminjamanAdminHandler(req: Request, res: Response) {
  const query = parseListQuery(req.query, {
    sortable: PEMINJAMAN_ADMIN_SORTABLE,
    defaultSort: 'createdAt',
    defaultOrder: 'desc',
  });
  const filter = parsePeminjamanAdminFilter(req.query);
  const data = await listPeminjamanAdmin(query, filter);
  return sendSuccess(res, data);
}

export async function setujuiPeminjamanHandler(req: Request, res: Response) {
  const { auth } = req as AuthenticatedRequest;
  const peminjaman = await setujuiPeminjaman(idParam(req), auth.userId);
  return sendSuccess<Peminjaman>(res, peminjaman, 200, 'Pengajuan peminjaman disetujui');
}

export async function tolakPeminjamanHandler(req: Request, res: Response) {
  const { auth } = req as AuthenticatedRequest;
  const { alasanTolak } = parseWithSchema(tolakPeminjamanSchema, req.body);
  const peminjaman = await tolakPeminjaman(idParam(req), auth.userId, alasanTolak);
  return sendSuccess<Peminjaman>(res, peminjaman, 200, 'Pengajuan peminjaman ditolak');
}

export async function kembalikanPeminjamanHandler(req: Request, res: Response) {
  const { auth } = req as AuthenticatedRequest;
  const peminjaman = await kembalikanPeminjaman(idParam(req), auth.userId);
  return sendSuccess<Peminjaman>(res, peminjaman, 200, 'Pengembalian alat berhasil dicatat');
}

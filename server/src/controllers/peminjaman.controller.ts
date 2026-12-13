import type { Request, Response } from 'express';
import type { KetersediaanAlat, Peminjaman } from '@fp-pweb/shared';
import type { AuthenticatedRequest } from '../middlewares/auth.middleware.js';
import {
  cekKetersediaanJadwal,
  createPeminjaman,
  deletePeminjaman,
  getPeminjaman,
  listJadwalAlat,
  listPeminjamanSaya,
  PEMINJAMAN_SAYA_SORTABLE,
  updatePeminjaman,
} from '../services/peminjaman.service.js';
import { parseListQuery } from '../utils/listQuery.js';
import { sendSuccess } from '../utils/response.js';
import { idParam, parseWithSchema } from '../utils/validate.js';
import {
  parseJadwalAlatQuery,
  parseKetersediaanQuery,
  parsePeminjamanSayaFilter,
  peminjamanInputSchema,
} from '../validators/peminjaman.schema.js';

export async function listPeminjamanSayaHandler(req: Request, res: Response) {
  const { auth } = req as AuthenticatedRequest;
  const query = parseListQuery(req.query, {
    sortable: PEMINJAMAN_SAYA_SORTABLE,
    defaultSort: 'createdAt',
    defaultOrder: 'desc',
  });
  const filter = parsePeminjamanSayaFilter(req.query);
  const data = await listPeminjamanSaya(auth.userId, query, filter);
  return sendSuccess(res, data);
}

export async function getPeminjamanHandler(req: Request, res: Response) {
  const { auth } = req as AuthenticatedRequest;
  const peminjaman = await getPeminjaman(idParam(req), auth);
  return sendSuccess<Peminjaman>(res, peminjaman);
}

export async function createPeminjamanHandler(req: Request, res: Response) {
  const { auth } = req as AuthenticatedRequest;
  const input = parseWithSchema(peminjamanInputSchema, req.body);
  const peminjaman = await createPeminjaman(auth.userId, input);
  return sendSuccess<Peminjaman>(res, peminjaman, 201, 'Pengajuan peminjaman berhasil dibuat');
}

export async function updatePeminjamanHandler(req: Request, res: Response) {
  const { auth } = req as AuthenticatedRequest;
  const input = parseWithSchema(peminjamanInputSchema, req.body);
  const peminjaman = await updatePeminjaman(idParam(req), auth.userId, input);
  return sendSuccess<Peminjaman>(res, peminjaman, 200, 'Pengajuan peminjaman berhasil diperbarui');
}

export async function deletePeminjamanHandler(req: Request, res: Response) {
  const { auth } = req as AuthenticatedRequest;
  const id = idParam(req);
  await deletePeminjaman(id, auth.userId);
  return sendSuccess(res, { id }, 200, 'Pengajuan peminjaman berhasil dibatalkan');
}

export async function cekKetersediaanJadwalHandler(req: Request, res: Response) {
  const query = parseKetersediaanQuery(req.query);
  const data = await cekKetersediaanJadwal(query);
  return sendSuccess<KetersediaanAlat[]>(res, data);
}

export async function listJadwalAlatHandler(req: Request, res: Response) {
  const query = parseJadwalAlatQuery(req.query);
  const data = await listJadwalAlat(query);
  return sendSuccess(res, data);
}

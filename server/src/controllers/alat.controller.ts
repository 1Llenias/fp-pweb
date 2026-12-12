import type { Request, Response } from 'express';
import type { Alat } from '@fp-pweb/shared';
import {
  ALAT_SORTABLE,
  createAlat,
  deleteAlat,
  getAlat,
  listAlat,
  updateAlat,
} from '../services/alat.service.js';
import { parseListQuery } from '../utils/listQuery.js';
import { sendSuccess } from '../utils/response.js';
import { idParam, parseWithSchema } from '../utils/validate.js';
import { alatInputSchema, parseAlatFilter } from '../validators/alat.schema.js';

export async function listAlatHandler(req: Request, res: Response) {
  const query = parseListQuery(req.query, {
    sortable: ALAT_SORTABLE,
    defaultSort: 'nama',
    defaultOrder: 'asc',
  });
  const filter = parseAlatFilter(req.query);
  const data = await listAlat(query, filter);
  return sendSuccess(res, data);
}

export async function getAlatHandler(req: Request, res: Response) {
  const alat = await getAlat(idParam(req));
  return sendSuccess<Alat>(res, alat);
}

export async function createAlatHandler(req: Request, res: Response) {
  const input = parseWithSchema(alatInputSchema, req.body);
  const alat = await createAlat(input);
  return sendSuccess<Alat>(res, alat, 201, 'Alat berhasil dibuat');
}

export async function updateAlatHandler(req: Request, res: Response) {
  const input = parseWithSchema(alatInputSchema, req.body);
  const alat = await updateAlat(idParam(req), input);
  return sendSuccess<Alat>(res, alat, 200, 'Alat berhasil diperbarui');
}

export async function deleteAlatHandler(req: Request, res: Response) {
  const id = idParam(req);
  await deleteAlat(id);
  return sendSuccess(res, { id }, 200, 'Alat berhasil dihapus');
}
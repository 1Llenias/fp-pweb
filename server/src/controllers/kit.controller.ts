import type { Request, Response } from 'express';
import type { Kit, KitKetersediaan } from '@fp-pweb/shared';
import {
  KIT_SORTABLE,
  cekKetersediaan,
  createKit,
  deleteKit,
  getKit,
  listKit,
  updateKit,
} from '../services/kit.service.js';
import { parseListQuery } from '../utils/listQuery.js';
import { sendSuccess } from '../utils/response.js';
import { idParam, parseWithSchema } from '../utils/validate.js';
import { kitInputSchema, parseJumlahPaket } from '../validators/kit.schema.js';

export async function listKitHandler(req: Request, res: Response) {
  const query = parseListQuery(req.query, {
    sortable: KIT_SORTABLE,
    defaultSort: 'nama',
    defaultOrder: 'asc',
  });
  return sendSuccess(res, await listKit(query));
}

export async function getKitHandler(req: Request, res: Response) {
  return sendSuccess<Kit>(res, await getKit(idParam(req)));
}

export async function ketersediaanKitHandler(req: Request, res: Response) {
  const hasil = await cekKetersediaan(idParam(req), parseJumlahPaket(req.query));
  return sendSuccess<KitKetersediaan>(res, hasil);
}

export async function createKitHandler(req: Request, res: Response) {
  const input = parseWithSchema(kitInputSchema, req.body);
  return sendSuccess<Kit>(res, await createKit(input), 201, 'Kit berhasil dibuat');
}

export async function updateKitHandler(req: Request, res: Response) {
  const input = parseWithSchema(kitInputSchema, req.body);
  return sendSuccess<Kit>(res, await updateKit(idParam(req), input), 200, 'Kit berhasil diperbarui');
}

export async function deleteKitHandler(req: Request, res: Response) {
  const id = idParam(req);
  await deleteKit(id);
  return sendSuccess(res, { id }, 200, 'Kit berhasil dihapus');
}
import type { Request, Response } from 'express';
import type { Kategori } from '@fp-pweb/shared';
import {
  KATEGORI_SORTABLE,
  createKategori,
  deleteKategori,
  getKategori,
  listKategori,
  updateKategori,
} from '../services/kategori.service.js';
import { parseListQuery } from '../utils/listQuery.js';
import { sendSuccess } from '../utils/response.js';
import { idParam, parseWithSchema } from '../utils/validate.js';
import { kategoriInputSchema } from '../validators/kategori.schema.js';

export async function listKategoriHandler(req: Request, res: Response) {
  const query = parseListQuery(req.query, {
    sortable: KATEGORI_SORTABLE,
    defaultSort: 'nama',
    defaultOrder: 'asc',
  });
  const data = await listKategori(query);
  return sendSuccess(res, data);
}

export async function getKategoriHandler(req: Request, res: Response) {
  const kategori = await getKategori(idParam(req));
  return sendSuccess<Kategori>(res, kategori);
}

export async function createKategoriHandler(req: Request, res: Response) {
  const input = parseWithSchema(kategoriInputSchema, req.body);
  const kategori = await createKategori(input);
  return sendSuccess<Kategori>(res, kategori, 201, 'Kategori berhasil dibuat');
}

export async function updateKategoriHandler(req: Request, res: Response) {
  const input = parseWithSchema(kategoriInputSchema, req.body);
  const kategori = await updateKategori(idParam(req), input);
  return sendSuccess<Kategori>(res, kategori, 200, 'Kategori berhasil diperbarui');
}

export async function deleteKategoriHandler(req: Request, res: Response) {
  const id = idParam(req);
  await deleteKategori(id);
  return sendSuccess(res, { id }, 200, 'Kategori berhasil dihapus');
}
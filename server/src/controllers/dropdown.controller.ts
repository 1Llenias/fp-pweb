import type { Request, Response } from 'express';
import {
  getAlatOptions,
  getKategoriOptions,
  getStatusPeminjamanOptions,
  getStatusUnitOptions,
} from '../services/dropdown.service.js';
import { sendSuccess } from '../utils/response.js';
import { parseAlatFilter } from '../validators/alat.schema.js';

export async function kategoriOptionsHandler(_req: Request, res: Response) {
  return sendSuccess(res, await getKategoriOptions());
}

export function statusUnitOptionsHandler(_req: Request, res: Response) {
  return sendSuccess(res, getStatusUnitOptions());
}

export function statusPeminjamanOptionsHandler(_req: Request, res: Response) {
  return sendSuccess(res, getStatusPeminjamanOptions());
}

// Opsional: ?kategoriId=..., ?tersedia=true (hanya alat yang stoknya ada)
export async function alatOptionsHandler(req: Request, res: Response) {
  return sendSuccess(res, await getAlatOptions(parseAlatFilter(req.query)));
}

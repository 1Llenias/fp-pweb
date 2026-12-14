import type { Request, Response } from 'express';
import type { VerifikasiBeritaAcara } from '@fp-pweb/shared';
import { getVerifikasiByKode } from '../services/verify.service.js';
import { sendSuccess } from '../utils/response.js';

export async function getVerifyHandler(req: Request, res: Response) {
  const raw = req.params.kode;
  const kode = Array.isArray(raw) ? raw[0] ?? '' : raw ?? '';
  const data = await getVerifikasiByKode(kode);
  return sendSuccess<VerifikasiBeritaAcara>(res, data);
}

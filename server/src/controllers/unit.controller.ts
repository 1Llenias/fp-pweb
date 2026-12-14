import type { Request, Response } from 'express';
import type { UnitAlat } from '@fp-pweb/shared';
import type { AuthenticatedRequest } from '../middlewares/auth.middleware.js';
import {
  createUnit,
  deleteUnit,
  listUnit,
  setStatusUnit,
  updateUnit,
} from '../services/unit.service.js';
import { sendSuccess } from '../utils/response.js';
import { idParam, parseWithSchema } from '../utils/validate.js';
import {
  unitCreateSchema,
  unitStatusSchema,
  unitUpdateSchema,
} from '../validators/unit.schema.js';

export async function listUnitHandler(req: Request, res: Response) {
  const units = await listUnit(idParam(req));
  return sendSuccess<UnitAlat[]>(res, units);
}

export async function createUnitHandler(req: Request, res: Response) {
  const { auth } = req as AuthenticatedRequest;
  const input = parseWithSchema(unitCreateSchema, req.body);
  const unit = await createUnit(idParam(req), input, auth.userId);
  return sendSuccess<UnitAlat>(res, unit, 201, 'Unit berhasil ditambahkan');
}

export async function updateUnitHandler(req: Request, res: Response) {
  const { auth } = req as AuthenticatedRequest;
  const input = parseWithSchema(unitUpdateSchema, req.body);
  const unit = await updateUnit(idParam(req, 'unitId'), input, auth.userId);
  return sendSuccess<UnitAlat>(res, unit, 200, 'Unit berhasil diperbarui');
}

export async function setStatusUnitHandler(req: Request, res: Response) {
  const { auth } = req as AuthenticatedRequest;
  const input = parseWithSchema(unitStatusSchema, req.body);
  const unit = await setStatusUnit(idParam(req, 'unitId'), input, auth.userId);
  return sendSuccess<UnitAlat>(res, unit, 200, 'Status unit berhasil diperbarui');
}

export async function deleteUnitHandler(req: Request, res: Response) {
  const { auth } = req as AuthenticatedRequest;
  const unitId = idParam(req, 'unitId');
  await deleteUnit(unitId, auth.userId);
  return sendSuccess(res, { id: unitId }, 200, 'Unit berhasil dihapus');
}
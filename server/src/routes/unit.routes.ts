import { Router } from 'express';
import {
  createUnitHandler,
  deleteUnitHandler,
  listUnitHandler,
  setStatusUnitHandler,
  updateUnitHandler,
} from '../controllers/unit.controller.js';
import { requireAuth, requireRole } from '../middlewares/auth.middleware.js';

// Dipasang di root apiRouter (apiRouter.use(unitRouter)) karena memuat dua awalan path:
// /alat/:id/unit dan /unit/:unitId. requireAuth dipasang PER RUTE (bukan router.use) supaya
// tidak ikut memblokir rute publik atau milik modul lain yang didaftarkan sesudahnya.
const baca = [requireAuth];
const tulis = [requireAuth, requireRole('ADMIN')];

export const unitRouter = Router();

unitRouter.get('/alat/:id/unit', ...baca, listUnitHandler);
unitRouter.post('/alat/:id/unit', ...tulis, createUnitHandler);
unitRouter.put('/unit/:unitId', ...tulis, updateUnitHandler);
unitRouter.patch('/unit/:unitId/status', ...tulis, setStatusUnitHandler);
unitRouter.delete('/unit/:unitId', ...tulis, deleteUnitHandler);
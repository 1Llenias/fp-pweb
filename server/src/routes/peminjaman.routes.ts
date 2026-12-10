import { Router } from 'express';
import {
  approvePeminjamanHandler,
  detailPeminjamanHandler,
  listPeminjamanHandler,
  rejectPeminjamanHandler,
  returnPeminjamanHandler,
} from '../controllers/peminjaman.controller.js';
import { requireAuth, requireRole } from '../middlewares/auth.middleware.js';

export const peminjamanRouter = Router();

peminjamanRouter.use(requireAuth);

peminjamanRouter.get('/', requireRole('ADMIN'), listPeminjamanHandler);

// Detail boleh diakses ADMIN atau pemilik pengajuan (dicek di service).
peminjamanRouter.get('/:id', detailPeminjamanHandler);

peminjamanRouter.post('/:id/approve', requireRole('ADMIN'), approvePeminjamanHandler);
peminjamanRouter.post('/:id/reject', requireRole('ADMIN'), rejectPeminjamanHandler);
peminjamanRouter.post('/:id/return', requireRole('ADMIN'), returnPeminjamanHandler);

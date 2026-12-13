import { Router } from 'express';
import {
  kembalikanPeminjamanHandler,
  listPeminjamanAdminHandler,
  setujuiPeminjamanHandler,
  tolakPeminjamanHandler,
} from '../controllers/peminjamanAdmin.controller.js';
import { requireAuth, requireRole } from '../middlewares/auth.middleware.js';

export const peminjamanAdminRouter = Router();

// Seluruh operasional persetujuan, penolakan, dan pengembalian hanya untuk ADMIN.
peminjamanAdminRouter.use(requireAuth, requireRole('ADMIN'));

peminjamanAdminRouter.get('/', listPeminjamanAdminHandler);
peminjamanAdminRouter.post('/:id/setujui', setujuiPeminjamanHandler);
peminjamanAdminRouter.post('/:id/tolak', tolakPeminjamanHandler);
peminjamanAdminRouter.post('/:id/kembalikan', kembalikanPeminjamanHandler);

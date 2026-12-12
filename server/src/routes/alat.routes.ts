import { Router } from 'express';
import {
  createAlatHandler,
  deleteAlatHandler,
  getAlatHandler,
  listAlatHandler,
  updateAlatHandler,
} from '../controllers/alat.controller.js';
import { requireAuth, requireRole } from '../middlewares/auth.middleware.js';

export const alatRouter = Router();

// Semua endpoint butuh login. Membaca boleh semua user, mengubah hanya ADMIN.
alatRouter.use(requireAuth);

alatRouter.get('/', listAlatHandler);
alatRouter.get('/:id', getAlatHandler);
alatRouter.post('/', requireRole('ADMIN'), createAlatHandler);
alatRouter.put('/:id', requireRole('ADMIN'), updateAlatHandler);
alatRouter.delete('/:id', requireRole('ADMIN'), deleteAlatHandler);
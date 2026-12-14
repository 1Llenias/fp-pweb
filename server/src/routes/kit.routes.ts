import { Router } from 'express';
import {
  createKitHandler,
  deleteKitHandler,
  getKitHandler,
  ketersediaanKitHandler,
  listKitHandler,
  updateKitHandler,
} from '../controllers/kit.controller.js';
import { requireAuth, requireRole } from '../middlewares/auth.middleware.js';

export const kitRouter = Router();

// Semua endpoint butuh login. Membaca boleh semua user, mengubah hanya ADMIN.
kitRouter.use(requireAuth);

kitRouter.get('/', listKitHandler);
kitRouter.get('/:id/ketersediaan', ketersediaanKitHandler);
kitRouter.get('/:id', getKitHandler);
kitRouter.post('/', requireRole('ADMIN'), createKitHandler);
kitRouter.put('/:id', requireRole('ADMIN'), updateKitHandler);
kitRouter.delete('/:id', requireRole('ADMIN'), deleteKitHandler);
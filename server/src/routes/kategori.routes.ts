import { Router } from 'express';
import {
  createKategoriHandler,
  deleteKategoriHandler,
  getKategoriHandler,
  listKategoriHandler,
  updateKategoriHandler,
} from '../controllers/kategori.controller.js';
import { requireAuth, requireRole } from '../middlewares/auth.middleware.js';

export const kategoriRouter = Router();

// Semua endpoint butuh login. Membaca boleh semua user, mengubah hanya ADMIN.
kategoriRouter.use(requireAuth);

kategoriRouter.get('/', listKategoriHandler);
kategoriRouter.get('/:id', getKategoriHandler);
kategoriRouter.post('/', requireRole('ADMIN'), createKategoriHandler);
kategoriRouter.put('/:id', requireRole('ADMIN'), updateKategoriHandler);
kategoriRouter.delete('/:id', requireRole('ADMIN'), deleteKategoriHandler);
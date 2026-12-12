import { Router } from 'express';
import {
  evaluateHandler,
  listTrustHandler,
  recomputeHandler,
  rincianSayaHandler,
} from '../controllers/trust.controller.js';
import { requireAuth, requireRole } from '../middlewares/auth.middleware.js';

export const trustRouter = Router();

// Semua butuh login; daftar & hitung ulang hanya untuk admin.
trustRouter.use(requireAuth);

trustRouter.get('/saya', rincianSayaHandler);
trustRouter.get('/', requireRole('ADMIN'), listTrustHandler);
trustRouter.post('/evaluasi', requireRole('ADMIN'), evaluateHandler);
trustRouter.post('/:userId/hitung-ulang', requireRole('ADMIN'), recomputeHandler);

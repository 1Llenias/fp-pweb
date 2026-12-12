import { Router } from 'express';
import {
  cekKetersediaanJadwalHandler,
  createPeminjamanHandler,
  deletePeminjamanHandler,
  getPeminjamanHandler,
  listJadwalAlatHandler,
  listPeminjamanSayaHandler,
  updatePeminjamanHandler,
} from '../controllers/peminjaman.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';

export const peminjamanUserRouter = Router();

// Semua endpoint peminjaman butuh login.
peminjamanUserRouter.use(requireAuth);

// Rute statis HARUS didaftarkan sebelum `/:id` agar tidak tertangkap sebagai parameter id.
peminjamanUserRouter.get('/saya', listPeminjamanSayaHandler);
peminjamanUserRouter.get('/ketersediaan', cekKetersediaanJadwalHandler);
peminjamanUserRouter.get('/jadwal', listJadwalAlatHandler);

peminjamanUserRouter.post('/', createPeminjamanHandler);
peminjamanUserRouter.get('/:id', getPeminjamanHandler);
peminjamanUserRouter.put('/:id', updatePeminjamanHandler);
peminjamanUserRouter.delete('/:id', deletePeminjamanHandler);

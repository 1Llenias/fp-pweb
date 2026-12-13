import { Router } from 'express';
import {
  alatOptionsHandler,
  kategoriOptionsHandler,
  statusPeminjamanOptionsHandler,
  statusUnitOptionsHandler,
} from '../controllers/dropdown.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';

export const dropdownRouter = Router();

// Pilihan dropdown untuk formulir. Semua user yang login boleh membaca.
dropdownRouter.use(requireAuth);

dropdownRouter.get('/kategori', kategoriOptionsHandler);
dropdownRouter.get('/status-unit', statusUnitOptionsHandler);
dropdownRouter.get('/status-peminjaman', statusPeminjamanOptionsHandler);
dropdownRouter.get('/alat', alatOptionsHandler);

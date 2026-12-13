import { Router } from 'express';
import {
  daftarTerlambatHandler,
  jalankanReminderHandler,
} from '../controllers/reminder.controller.js';
import { requireAuth, requireRole } from '../middlewares/auth.middleware.js';

export const reminderRouter = Router();

reminderRouter.use(requireAuth, requireRole('ADMIN'));

reminderRouter.get('/terlambat', daftarTerlambatHandler);
reminderRouter.post('/jalankan', jalankanReminderHandler);

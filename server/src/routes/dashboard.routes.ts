import { Router } from 'express';
import { getRingkasanHandler } from '../controllers/dashboard.controller.js';
import { requireAuth, requireRole } from '../middlewares/auth.middleware.js';

export const dashboardRouter = Router();

dashboardRouter.use(requireAuth, requireRole('ADMIN'));

dashboardRouter.get('/ringkasan', getRingkasanHandler);

import { Router } from 'express';
import { listAuditLogsHandler } from '../controllers/audit.controller.js';
import { requireAuth, requireRole } from '../middlewares/auth.middleware.js';

export const auditRouter = Router();

// Audit trail bersifat sensitif: hanya ADMIN yang boleh membaca.
auditRouter.use(requireAuth, requireRole('ADMIN'));

auditRouter.get('/', listAuditLogsHandler);

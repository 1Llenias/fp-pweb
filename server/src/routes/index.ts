import { Router } from 'express';
import { authRouter } from './auth.routes.js';
import { healthRouter } from './health.routes.js';
import { kategoriRouter } from './kategori.routes.js';
import { alatRouter } from './alat.routes.js';
import { dropdownRouter } from './dropdown.routes.js';
import { peminjamanUserRouter } from './peminjaman.routes.js';
import { peminjamanAdminRouter } from './peminjamanAdmin.routes.js';
import { auditRouter } from './audit.routes.js';
import { dashboardRouter } from './dashboard.routes.js';
import { trustRouter } from './trust.routes.js';
import { reminderRouter } from './reminder.routes.js';
import { kitRouter } from './kit.routes.js';

export const apiRouter = Router();

apiRouter.use('/health', healthRouter);
apiRouter.use('/auth', authRouter);
apiRouter.use('/kategori', kategoriRouter);
apiRouter.use('/alat', alatRouter);
apiRouter.use('/dropdown', dropdownRouter);
apiRouter.use('/peminjaman', peminjamanUserRouter);
apiRouter.use('/peminjaman', peminjamanAdminRouter);
apiRouter.use('/audit-log', auditRouter);
apiRouter.use('/dashboard', dashboardRouter);
apiRouter.use('/trust', trustRouter);
apiRouter.use('/reminder', reminderRouter);
apiRouter.use('/kit', kitRouter);

import { Router } from 'express';
import { authRouter } from './auth.routes.js';
import { healthRouter } from './health.routes.js';
import { peminjamanRouter } from './peminjaman.routes.js';

export const apiRouter = Router();

apiRouter.use('/health', healthRouter);
apiRouter.use('/auth', authRouter);
apiRouter.use('/peminjaman', peminjamanRouter);

// TODO: Tambahkan route domain bisnis Anda di sini (CRUD, filter/search/sort/pagination, dropdown options)

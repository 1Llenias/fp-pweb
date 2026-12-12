import { Router } from 'express';
import { authRouter } from './auth.routes.js';
import { healthRouter } from './health.routes.js';
import { kategoriRouter } from './kategori.routes.js';
import { alatRouter } from './alat.routes.js';
import { dropdownRouter } from './dropdown.routes.js';
import { unitRouter } from './unit.routes.js';

export const apiRouter = Router();

apiRouter.use('/health', healthRouter);
apiRouter.use('/auth', authRouter);
apiRouter.use('/kategori', kategoriRouter);
apiRouter.use('/alat', alatRouter);
apiRouter.use('/dropdown', dropdownRouter);
apiRouter.use(unitRouter);

// TODO: Tambahkan route domain bisnis Anda di sini (CRUD, filter/search/sort/pagination, dropdown options)

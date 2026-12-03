import { Router } from 'express';
import { healthRouter } from './health.routes.js';

export const apiRouter = Router();

apiRouter.use('/health', healthRouter);

// TODO: Tambahkan route domain bisnis Anda di sini (CRUD, filter/search/sort/pagination, dropdown options)

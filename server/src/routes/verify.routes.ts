import { Router } from 'express';
import { getVerifyHandler } from '../controllers/verify.controller.js';

export const verifyRouter = Router();

verifyRouter.get('/:kode', getVerifyHandler);

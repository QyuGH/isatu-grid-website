import { Router } from 'express';
import { requireAuth, requireOfficer } from '../../middleware/auth.middleware.js';
import { showOverview } from './overview.controller.js';

export const overviewRouter = Router();

overviewRouter.use(requireAuth, requireOfficer);
overviewRouter.get('/', showOverview);

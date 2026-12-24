import { Router } from 'express';
import { requireAuth, requireOfficer } from '../../middleware/auth.middleware.js';
import { validateBody } from '../../middleware/validate.middleware.js';
import {
  createPenalty,
  listLevels,
  listPenalties,
  markPenaltyResolved,
} from './penalties.controller.js';
import { issuePenaltySchema } from './penalties.schema.js';

export const penaltiesRouter = Router();

penaltiesRouter.use(requireAuth, requireOfficer);

penaltiesRouter.get('/', listPenalties);
penaltiesRouter.get('/levels', listLevels);
penaltiesRouter.post('/', validateBody(issuePenaltySchema), createPenalty);
penaltiesRouter.patch('/:penaltyId/resolve', markPenaltyResolved);

import { Router } from 'express';
import { requireAuth, requireOfficer } from '../../middleware/auth.middleware.js';
import { validateBody } from '../../middleware/validate.middleware.js';
import {
  createFee,
  createPayment,
  listFeeRoster,
  listFees,
  listStudentPayments,
  updateFee,
} from './fees.controller.js';
import { createPaymentSchema, feeBodySchema } from './fees.schema.js';

export const feesRouter = Router();

feesRouter.use(requireAuth, requireOfficer);

feesRouter.get('/', listFees);
feesRouter.post('/', validateBody(feeBodySchema), createFee);
feesRouter.patch('/:feeId', validateBody(feeBodySchema), updateFee);
feesRouter.get('/:feeId/roster', listFeeRoster);
feesRouter.get('/:feeId/payments/:userId', listStudentPayments);
feesRouter.post('/:feeId/payments', validateBody(createPaymentSchema), createPayment);

import { Router } from 'express';
import multer from 'multer';
import { requireAuth, requireOfficer } from '../../middleware/auth.middleware.js';
import { validateBody } from '../../middleware/validate.middleware.js';
import {
  createExpense,
  listExpenses,
  updateExpense,
  updateExpenseStatus,
} from './expenses.controller.js';
import { expenseBodySchema, updateExpenseStatusSchema } from './expenses.schema.js';

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

export const expensesRouter = Router();

expensesRouter.use(requireAuth, requireOfficer);

expensesRouter.get('/', listExpenses);
expensesRouter.post('/', upload.single('receipt'), validateBody(expenseBodySchema), createExpense);
expensesRouter.patch(
  '/:expenseId',
  upload.single('receipt'),
  validateBody(expenseBodySchema),
  updateExpense
);
expensesRouter.patch(
  '/:expenseId/status',
  validateBody(updateExpenseStatusSchema),
  updateExpenseStatus
);

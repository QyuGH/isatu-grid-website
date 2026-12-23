import { NextFunction, Request, Response } from 'express';
import { sendError, sendSuccess } from '../../utils/response.js';
import {
  changeExpenseStatus,
  createNewExpense,
  editExpense,
  getExpenses,
} from './expenses.service.js';

export async function listExpenses(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const expenses = await getExpenses();
    sendSuccess(res, expenses);
  } catch (err) {
    next(err);
  }
}

export async function createExpense(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const expense = await createNewExpense(req.body, req.auth!.userId, req.file?.buffer);
    if (!expense) {
      sendError(res, 'No active term found', 400);
      return;
    }
    sendSuccess(res, expense, 201);
  } catch (err) {
    next(err);
  }
}

export async function updateExpense(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const expenseId = Number(req.params.expenseId);
    if (!Number.isInteger(expenseId) || expenseId <= 0) {
      sendError(res, 'Invalid expense ID', 400);
      return;
    }

    const updated = await editExpense(expenseId, req.body, req.file?.buffer);
    if (!updated) {
      sendError(res, 'Expense not found', 404);
      return;
    }
    sendSuccess(res, { expenseId });
  } catch (err) {
    next(err);
  }
}

export async function updateExpenseStatus(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const expenseId = Number(req.params.expenseId);
    if (!Number.isInteger(expenseId) || expenseId <= 0) {
      sendError(res, 'Invalid expense ID', 400);
      return;
    }

    const { status } = req.body as { status: 'approved' | 'rejected' };
    const updated = await changeExpenseStatus(expenseId, status, req.auth!.userId);
    if (!updated) {
      sendError(res, 'Pending expense not found', 404);
      return;
    }
    sendSuccess(res, { expenseId, status });
  } catch (err) {
    next(err);
  }
}

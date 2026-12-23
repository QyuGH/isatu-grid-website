import { NextFunction, Request, Response } from 'express';
import { sendError, sendSuccess } from '../../utils/response.js';
import {
  createNewFee,
  editFee,
  getFeeRoster,
  getFees,
  getStudentPayments,
  recordStudentPayment,
} from './fees.service.js';

export async function listFees(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const fees = await getFees();
    sendSuccess(res, fees);
  } catch (err) {
    next(err);
  }
}

export async function createFee(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { name, amount, isMandatory } = req.body as {
      name: string;
      amount: number;
      isMandatory: boolean;
    };
    const fee = await createNewFee(name, amount, isMandatory, req.auth!.userId);
    if (!fee) {
      sendError(res, 'No active term found', 400);
      return;
    }
    sendSuccess(res, fee, 201);
  } catch (err) {
    next(err);
  }
}

export async function updateFee(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const feeId = Number(req.params.feeId);
    if (!Number.isInteger(feeId) || feeId <= 0) {
      sendError(res, 'Invalid fee ID', 400);
      return;
    }

    const { name, amount, isMandatory } = req.body as {
      name: string;
      amount: number;
      isMandatory: boolean;
    };
    const updated = await editFee(feeId, name, amount, isMandatory);
    if (!updated) {
      sendError(res, 'Fee not found', 404);
      return;
    }
    sendSuccess(res, { feeId });
  } catch (err) {
    next(err);
  }
}

export async function listFeeRoster(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const feeId = Number(req.params.feeId);
    if (!Number.isInteger(feeId) || feeId <= 0) {
      sendError(res, 'Invalid fee ID', 400);
      return;
    }

    const data = await getFeeRoster(feeId);
    if (!data) {
      sendError(res, 'Fee not found', 404);
      return;
    }
    sendSuccess(res, data);
  } catch (err) {
    next(err);
  }
}

export async function listStudentPayments(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const feeId = Number(req.params.feeId);
    const userId = Number(req.params.userId);
    if (!Number.isInteger(feeId) || feeId <= 0 || !Number.isInteger(userId) || userId <= 0) {
      sendError(res, 'Invalid fee or user ID', 400);
      return;
    }

    const history = await getStudentPayments(feeId, userId);
    sendSuccess(res, history);
  } catch (err) {
    next(err);
  }
}

export async function createPayment(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const feeId = Number(req.params.feeId);
    if (!Number.isInteger(feeId) || feeId <= 0) {
      sendError(res, 'Invalid fee ID', 400);
      return;
    }

    const { userId, amount, datePaid } = req.body as {
      userId: number;
      amount: number;
      datePaid: string;
    };
    const result = await recordStudentPayment(feeId, userId, amount, datePaid, req.auth!.userId);
    if (result.error) {
      sendError(res, result.error, 400);
      return;
    }
    sendSuccess(res, { paymentId: result.paymentId }, 201);
  } catch (err) {
    next(err);
  }
}

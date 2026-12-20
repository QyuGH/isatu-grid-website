import { NextFunction, Request, Response } from 'express';
import { sendError, sendSuccess } from '../../utils/response.js';
import { getCurrentUser, loginUser, verifyOfficerPassword } from './auth.service.js';

export async function login(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { idNumber, password } = req.body as { idNumber: string; password: string };
    const result = await loginUser(idNumber, password);
    if (!result) {
      sendError(res, 'Invalid ID number or password', 401);
      return;
    }
    sendSuccess(res, result);
  } catch (err) {
    next(err);
  }
}

export async function verifyOfficer(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { password } = req.body as { password: string };
    const result = await verifyOfficerPassword(req.auth!.userId, password);
    if (!result) {
      sendError(res, 'Verification failed', 403);
      return;
    }
    sendSuccess(res, result);
  } catch (err) {
    next(err);
  }
}

export async function me(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const user = await getCurrentUser(req.auth!.userId);
    if (!user) {
      sendError(res, 'User not found', 404);
      return;
    }
    sendSuccess(res, { user, officerVerified: req.auth!.officerVerified });
  } catch (err) {
    next(err);
  }
}

import { NextFunction, Request, Response } from 'express';
import { sendError, sendSuccess } from '../../utils/response.js';
import {
  getPenalties,
  getPenaltyLevels,
  issuePenalty,
  resolvePenalty,
} from './penalties.service.js';

export async function listPenalties(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const penalties = await getPenalties();
    sendSuccess(res, penalties);
  } catch (err) {
    next(err);
  }
}

export async function listLevels(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const levels = await getPenaltyLevels();
    sendSuccess(res, levels);
  } catch (err) {
    next(err);
  }
}

export async function createPenalty(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { userId, levelId, reason } = req.body as {
      userId: number;
      levelId: number;
      reason: string;
    };
    const penaltyId = await issuePenalty(userId, levelId, reason, req.auth!.userId);
    if (!penaltyId) {
      sendError(res, 'No active term found', 400);
      return;
    }
    sendSuccess(res, { penaltyId }, 201);
  } catch (err) {
    next(err);
  }
}

export async function markPenaltyResolved(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const penaltyId = Number(req.params.penaltyId);
    if (!Number.isInteger(penaltyId) || penaltyId <= 0) {
      sendError(res, 'Invalid penalty ID', 400);
      return;
    }

    const updated = await resolvePenalty(penaltyId, req.auth!.userId);
    if (!updated) {
      sendError(res, 'Active penalty not found', 404);
      return;
    }
    sendSuccess(res, { penaltyId });
  } catch (err) {
    next(err);
  }
}

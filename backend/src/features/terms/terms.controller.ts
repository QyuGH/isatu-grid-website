import { NextFunction, Request, Response } from 'express';
import { sendError, sendSuccess } from '../../utils/response.js';
import { activateTerm, addTerm, getAllTerms } from './terms.service.js';

export async function listTerms(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const terms = await getAllTerms();
    sendSuccess(res, terms);
  } catch (err) {
    next(err);
  }
}

export async function createTerm(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { name, startDate, endDate } = req.body as {
      name: string;
      startDate: string;
      endDate: string;
    };
    const term = await addTerm(name, startDate, endDate);
    sendSuccess(res, term, 201);
  } catch (err) {
    next(err);
  }
}

export async function setActiveTerm(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const termId = Number(req.params.termId);
    if (!Number.isInteger(termId) || termId <= 0) {
      sendError(res, 'Invalid term ID', 400);
      return;
    }

    const term = await activateTerm(termId);
    if (!term) {
      sendError(res, 'Term not found', 404);
      return;
    }

    sendSuccess(res, term);
  } catch (err) {
    next(err);
  }
}

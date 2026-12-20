import { NextFunction, Request, Response } from 'express';
import { checkDatabaseConnection } from './health.model.js';
import { sendError, sendSuccess } from '../../utils/response.js';

export async function getHealth(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const dbConnected = await checkDatabaseConnection();
    if (!dbConnected) {
      sendError(res, 'Database check failed', 503);
      return;
    }
    sendSuccess(res, { status: 'ok', database: 'connected' });
  } catch (err) {
    next(err);
  }
}

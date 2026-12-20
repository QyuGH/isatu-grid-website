import { NextFunction, Request, Response } from 'express';
import { logger } from '../config/logger.js';
import { sendError } from '../utils/response.js';

export function errorMiddleware(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  logger.error(err);
  sendError(res, 'Internal server error', 500);
}

import { NextFunction, Request, Response } from 'express';
import { sendSuccess } from '../../utils/response.js';
import { getOverview } from './overview.service.js';

export async function showOverview(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const overview = await getOverview();
    sendSuccess(res, overview);
  } catch (err) {
    next(err);
  }
}

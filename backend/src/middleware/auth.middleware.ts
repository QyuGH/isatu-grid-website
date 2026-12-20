import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { hasActiveOfficerPosition } from '../features/auth/auth.model.js';
import { sendError } from '../utils/response.js';

export interface AuthPayload {
  userId: number;
  officerVerified: boolean;
}

declare module 'express-serve-static-core' {
  interface Request {
    auth?: AuthPayload;
  }
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    sendError(res, 'Authentication required', 401);
    return;
  }

  const token = header.slice(7);
  try {
    const payload = jwt.verify(token, env.JWT_SECRET) as AuthPayload;
    req.auth = payload;
    next();
  } catch {
    sendError(res, 'Invalid or expired token', 401);
  }
}

export async function requireOfficer(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  if (!req.auth) {
    sendError(res, 'Authentication required', 401);
    return;
  }

  if (!req.auth.officerVerified) {
    sendError(res, 'Officer verification required', 403);
    return;
  }

  try {
    const isOfficer = await hasActiveOfficerPosition(req.auth.userId);
    if (!isOfficer) {
      sendError(res, 'Officer access denied', 403);
      return;
    }
    next();
  } catch (err) {
    next(err);
  }
}

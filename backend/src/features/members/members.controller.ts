import { NextFunction, Request, Response } from 'express';
import { sendError, sendSuccess } from '../../utils/response.js';
import {
  addMember,
  assignMemberPosition,
  changeMemberStatus,
  editMember,
  getAllMembers,
  importMembersFromCsv,
} from './members.service.js';

export async function listMembers(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const members = await getAllMembers();
    sendSuccess(res, members);
  } catch (err) {
    next(err);
  }
}

export async function createMember(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await addMember(req.body);
    if (result.error) {
      sendError(res, result.error, 409);
      return;
    }
    sendSuccess(res, result.member, 201);
  } catch (err) {
    next(err);
  }
}

export async function updateMember(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = Number(req.params.userId);
    if (!Number.isInteger(userId) || userId <= 0) {
      sendError(res, 'Invalid user ID', 400);
      return;
    }

    const result = await editMember(userId, req.body);
    if (result.notFound) {
      sendError(res, 'Member not found', 404);
      return;
    }
    if (result.error) {
      sendError(res, result.error, 409);
      return;
    }
    sendSuccess(res, result.member);
  } catch (err) {
    next(err);
  }
}

export async function updateMemberStatus(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = Number(req.params.userId);
    if (!Number.isInteger(userId) || userId <= 0) {
      sendError(res, 'Invalid user ID', 400);
      return;
    }

    const { isActive } = req.body as { isActive: boolean };
    const member = await changeMemberStatus(userId, isActive);
    if (!member) {
      sendError(res, 'Member not found', 404);
      return;
    }
    sendSuccess(res, member);
  } catch (err) {
    next(err);
  }
}

export async function assignPosition(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = Number(req.params.userId);
    if (!Number.isInteger(userId) || userId <= 0) {
      sendError(res, 'Invalid user ID', 400);
      return;
    }

    const { position } = req.body as { position: string };
    const status = await assignMemberPosition(userId, position);
    if (status === 'user_not_found') {
      sendError(res, 'Member not found', 404);
      return;
    }
    if (status === 'no_active_term') {
      sendError(res, 'No active term found', 400);
      return;
    }

    sendSuccess(res, { userId, position: position.trim() || null });
  } catch (err) {
    next(err);
  }
}

export async function importMembers(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.file) {
      sendError(res, 'CSV file is required', 400);
      return;
    }

    const result = await importMembersFromCsv(req.file.buffer);
    if (result.errors && result.errors.length > 0) {
      sendError(res, 'Import validation failed', 400, {
        totalRows: result.totalRows,
        errors: result.errors,
      });
      return;
    }

    sendSuccess(res, { importedCount: result.importedCount, totalRows: result.totalRows }, 201);
  } catch (err) {
    next(err);
  }
}

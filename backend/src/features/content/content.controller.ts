import { NextFunction, Request, Response } from 'express';
import { sendError, sendSuccess } from '../../utils/response.js';
import {
  createNewAnnouncement,
  createNewFaculty,
  editAnnouncement,
  editFaculty,
  getAnnouncements,
  getFaculty,
  removeAnnouncement,
  removeFaculty,
} from './content.service.js';

export async function listAnnouncements(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const items = await getAnnouncements();
    sendSuccess(res, items);
  } catch (err) {
    next(err);
  }
}

export async function createAnnouncement(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { title, body } = req.body as { title: string; body: string };
    const announcementId = await createNewAnnouncement(title, body, req.auth!.userId);
    sendSuccess(res, { announcementId }, 201);
  } catch (err) {
    next(err);
  }
}

export async function updateAnnouncement(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const announcementId = Number(req.params.announcementId);
    if (!Number.isInteger(announcementId) || announcementId <= 0) {
      sendError(res, 'Invalid announcement ID', 400);
      return;
    }

    const { title, body } = req.body as { title: string; body: string };
    const updated = await editAnnouncement(announcementId, title, body);
    if (!updated) {
      sendError(res, 'Announcement not found', 404);
      return;
    }
    sendSuccess(res, { announcementId });
  } catch (err) {
    next(err);
  }
}

export async function deleteAnnouncement(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const announcementId = Number(req.params.announcementId);
    if (!Number.isInteger(announcementId) || announcementId <= 0) {
      sendError(res, 'Invalid announcement ID', 400);
      return;
    }

    const status = await removeAnnouncement(announcementId);
    if (status === 'linked_to_event') {
      sendError(res, 'Cannot delete an announcement linked to an event', 409);
      return;
    }
    if (status === 'not_found') {
      sendError(res, 'Announcement not found', 404);
      return;
    }
    sendSuccess(res, { announcementId });
  } catch (err) {
    next(err);
  }
}

export async function listFaculty(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const items = await getFaculty();
    sendSuccess(res, items);
  } catch (err) {
    next(err);
  }
}

export async function createFaculty(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { fullName, titlePosition, bio } = req.body as {
      fullName: string;
      titlePosition: string;
      bio: string;
    };
    const facultyId = await createNewFaculty(fullName, titlePosition, bio, req.auth!.userId);
    sendSuccess(res, { facultyId }, 201);
  } catch (err) {
    next(err);
  }
}

export async function updateFaculty(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const facultyId = Number(req.params.facultyId);
    if (!Number.isInteger(facultyId) || facultyId <= 0) {
      sendError(res, 'Invalid faculty ID', 400);
      return;
    }

    const { fullName, titlePosition, bio } = req.body as {
      fullName: string;
      titlePosition: string;
      bio: string;
    };
    const updated = await editFaculty(facultyId, fullName, titlePosition, bio);
    if (!updated) {
      sendError(res, 'Faculty member not found', 404);
      return;
    }
    sendSuccess(res, { facultyId });
  } catch (err) {
    next(err);
  }
}

export async function deleteFaculty(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const facultyId = Number(req.params.facultyId);
    if (!Number.isInteger(facultyId) || facultyId <= 0) {
      sendError(res, 'Invalid faculty ID', 400);
      return;
    }

    const deleted = await removeFaculty(facultyId);
    if (!deleted) {
      sendError(res, 'Faculty member not found', 404);
      return;
    }
    sendSuccess(res, { facultyId });
  } catch (err) {
    next(err);
  }
}

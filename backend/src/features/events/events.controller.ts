import { NextFunction, Request, Response } from 'express';
import { sendError, sendSuccess } from '../../utils/response.js';
import {
  addSession,
  createNewEvent,
  editEvent,
  editSessionTimes,
  getAnnouncementOptions,
  getEventDetail,
  getEvents,
  getSessionAttendees,
  scanStudentQr,
} from './events.service.js';

export async function listEvents(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const events = await getEvents();
    sendSuccess(res, events);
  } catch (err) {
    next(err);
  }
}

export async function listAnnouncementOptions(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const options = await getAnnouncementOptions();
    sendSuccess(res, options);
  } catch (err) {
    next(err);
  }
}

export async function getEvent(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const eventId = Number(req.params.eventId);
    if (!Number.isInteger(eventId) || eventId <= 0) {
      sendError(res, 'Invalid event ID', 400);
      return;
    }

    const detail = await getEventDetail(eventId);
    if (!detail) {
      sendError(res, 'Event not found', 404);
      return;
    }
    sendSuccess(res, detail);
  } catch (err) {
    next(err);
  }
}

export async function createEvent(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const event = await createNewEvent(req.body, req.auth!.userId, req.file?.buffer);
    if (!event) {
      sendError(res, 'No active term found', 400);
      return;
    }
    sendSuccess(res, event, 201);
  } catch (err) {
    next(err);
  }
}

export async function updateEvent(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const eventId = Number(req.params.eventId);
    if (!Number.isInteger(eventId) || eventId <= 0) {
      sendError(res, 'Invalid event ID', 400);
      return;
    }

    const updated = await editEvent(eventId, req.body, req.file?.buffer);
    if (!updated) {
      sendError(res, 'Event not found', 404);
      return;
    }
    sendSuccess(res, { eventId });
  } catch (err) {
    next(err);
  }
}

export async function createSession(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const eventId = Number(req.params.eventId);
    if (!Number.isInteger(eventId) || eventId <= 0) {
      sendError(res, 'Invalid event ID', 400);
      return;
    }

    const { label, startTime, endTime } = req.body as {
      label: string;
      startTime: string;
      endTime: string;
    };
    const session = await addSession(eventId, label, startTime, endTime, req.auth!.userId);
    if (!session) {
      sendError(res, 'Event not found', 404);
      return;
    }
    sendSuccess(res, session, 201);
  } catch (err) {
    next(err);
  }
}

export async function updateSessionTimes(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const sessionId = Number(req.params.sessionId);
    if (!Number.isInteger(sessionId) || sessionId <= 0) {
      sendError(res, 'Invalid session ID', 400);
      return;
    }

    const { startTime, endTime } = req.body as { startTime: string; endTime: string };
    const updated = await editSessionTimes(sessionId, startTime, endTime, req.auth!.userId);
    if (!updated) {
      sendError(res, 'Session not found', 404);
      return;
    }
    sendSuccess(res, { sessionId });
  } catch (err) {
    next(err);
  }
}

export async function listSessionAttendees(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const sessionId = Number(req.params.sessionId);
    if (!Number.isInteger(sessionId) || sessionId <= 0) {
      sendError(res, 'Invalid session ID', 400);
      return;
    }

    const data = await getSessionAttendees(sessionId);
    if (!data) {
      sendError(res, 'Session not found', 404);
      return;
    }
    sendSuccess(res, data);
  } catch (err) {
    next(err);
  }
}

export async function scanQr(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const sessionId = Number(req.params.sessionId);
    if (!Number.isInteger(sessionId) || sessionId <= 0) {
      sendError(res, 'Invalid session ID', 400);
      return;
    }

    const { qrToken } = req.body as { qrToken: string };
    const result = await scanStudentQr(sessionId, qrToken, req.auth!.userId);
    if (result.error) {
      sendError(res, result.error, result.statusCode);
      return;
    }
    sendSuccess(res, result.data, 201);
  } catch (err) {
    next(err);
  }
}

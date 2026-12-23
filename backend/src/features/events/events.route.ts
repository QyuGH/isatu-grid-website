import { Router } from 'express';
import multer from 'multer';
import { requireAuth, requireOfficer } from '../../middleware/auth.middleware.js';
import { validateBody } from '../../middleware/validate.middleware.js';
import {
  createEvent,
  createSession,
  getEvent,
  listAnnouncementOptions,
  listEvents,
  listSessionAttendees,
  scanQr,
  updateEvent,
  updateSessionTimes,
} from './events.controller.js';
import {
  createSessionSchema,
  eventBodySchema,
  scanQrSchema,
  updateSessionTimesSchema,
} from './events.schema.js';

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

export const eventsRouter = Router();

eventsRouter.use(requireAuth, requireOfficer);

eventsRouter.get('/', listEvents);
eventsRouter.get('/announcements', listAnnouncementOptions);
eventsRouter.post('/', upload.single('image'), validateBody(eventBodySchema), createEvent);
eventsRouter.get('/:eventId', getEvent);
eventsRouter.patch('/:eventId', upload.single('image'), validateBody(eventBodySchema), updateEvent);
eventsRouter.post('/:eventId/sessions', validateBody(createSessionSchema), createSession);
eventsRouter.patch(
  '/sessions/:sessionId/times',
  validateBody(updateSessionTimesSchema),
  updateSessionTimes
);
eventsRouter.get('/sessions/:sessionId/attendees', listSessionAttendees);
eventsRouter.post('/sessions/:sessionId/scan', validateBody(scanQrSchema), scanQr);

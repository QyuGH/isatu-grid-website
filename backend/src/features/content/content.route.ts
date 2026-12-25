import { Router } from 'express';
import { requireAuth, requireOfficer } from '../../middleware/auth.middleware.js';
import { validateBody } from '../../middleware/validate.middleware.js';
import {
  createAnnouncement,
  createFaculty,
  deleteAnnouncement,
  deleteFaculty,
  listAnnouncements,
  listFaculty,
  updateAnnouncement,
  updateFaculty,
} from './content.controller.js';
import { announcementBodySchema, facultyBodySchema } from './content.schema.js';

export const contentRouter = Router();

contentRouter.use(requireAuth, requireOfficer);

contentRouter.get('/announcements', listAnnouncements);
contentRouter.post('/announcements', validateBody(announcementBodySchema), createAnnouncement);
contentRouter.patch(
  '/announcements/:announcementId',
  validateBody(announcementBodySchema),
  updateAnnouncement
);
contentRouter.delete('/announcements/:announcementId', deleteAnnouncement);

contentRouter.get('/faculty', listFaculty);
contentRouter.post('/faculty', validateBody(facultyBodySchema), createFaculty);
contentRouter.patch('/faculty/:facultyId', validateBody(facultyBodySchema), updateFaculty);
contentRouter.delete('/faculty/:facultyId', deleteFaculty);

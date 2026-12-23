import { Router } from 'express';
import { requireAuth, requireOfficer } from '../../middleware/auth.middleware.js';
import { validateBody } from '../../middleware/validate.middleware.js';
import { createReport, getReport, listReports, previewReport } from './reports.controller.js';
import { generateReportSchema } from './reports.schema.js';

export const reportsRouter = Router();

reportsRouter.use(requireAuth, requireOfficer);

reportsRouter.get('/', listReports);
reportsRouter.get('/preview', previewReport);
reportsRouter.get('/:reportId', getReport);
reportsRouter.post('/', validateBody(generateReportSchema), createReport);

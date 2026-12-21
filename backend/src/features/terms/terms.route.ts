import { Router } from 'express';
import { requireAuth, requireOfficer } from '../../middleware/auth.middleware.js';
import { validateBody } from '../../middleware/validate.middleware.js';
import { createTerm, listTerms, setActiveTerm } from './terms.controller.js';
import { createTermSchema } from './terms.schema.js';

export const termsRouter = Router();

termsRouter.use(requireAuth, requireOfficer);

termsRouter.get('/', listTerms);
termsRouter.post('/', validateBody(createTermSchema), createTerm);
termsRouter.patch('/:termId/activate', setActiveTerm);

import { Router } from 'express';
import multer from 'multer';
import { requireAuth, requireOfficer } from '../../middleware/auth.middleware.js';
import { validateBody } from '../../middleware/validate.middleware.js';
import {
  assignPosition,
  createMember,
  importMembers,
  listMembers,
  updateMember,
  updateMemberStatus,
} from './members.controller.js';
import {
  assignPositionSchema,
  createMemberSchema,
  updateMemberSchema,
  updateStatusSchema,
} from './members.schema.js';

const upload = multer({ storage: multer.memoryStorage() });

export const membersRouter = Router();

membersRouter.use(requireAuth, requireOfficer);

membersRouter.get('/', listMembers);
membersRouter.post('/', validateBody(createMemberSchema), createMember);
membersRouter.post('/import', upload.single('file'), importMembers);
membersRouter.patch('/:userId', validateBody(updateMemberSchema), updateMember);
membersRouter.patch('/:userId/status', validateBody(updateStatusSchema), updateMemberStatus);
membersRouter.put('/:userId/position', validateBody(assignPositionSchema), assignPosition);

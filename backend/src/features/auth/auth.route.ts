import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { requireAuth } from '../../middleware/auth.middleware.js';
import { validateBody } from '../../middleware/validate.middleware.js';
import { login, me, verifyOfficer } from './auth.controller.js';
import { loginSchema, verifyOfficerSchema } from './auth.schema.js';

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
});

export const authRouter = Router();

authRouter.post('/login', authLimiter, validateBody(loginSchema), login);
authRouter.post(
  '/verify-officer',
  authLimiter,
  requireAuth,
  validateBody(verifyOfficerSchema),
  verifyOfficer
);
authRouter.get('/me', requireAuth, me);

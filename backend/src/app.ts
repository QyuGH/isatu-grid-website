import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { pinoHttp } from 'pino-http';
import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { authRouter } from './features/auth/auth.route.js';
import { contentRouter } from './features/content/content.route.js';
import { eventsRouter } from './features/events/events.route.js';
import { expensesRouter } from './features/expenses/expenses.route.js';
import { feesRouter } from './features/fees/fees.route.js';
import { healthRouter } from './features/health/health.route.js';
import { membersRouter } from './features/members/members.route.js';
import { overviewRouter } from './features/overview/overview.route.js';
import { penaltiesRouter } from './features/penalties/penalties.route.js';
import { reportsRouter } from './features/reports/reports.route.js';
import { termsRouter } from './features/terms/terms.route.js';
import { errorMiddleware } from './middleware/error.middleware.js';

export const app = express();

app.use(helmet());
app.use(cors({ origin: env.CORS_ORIGIN }));
app.use(express.json());
app.use(pinoHttp({ logger }));

app.use('/api/health', healthRouter);
app.use('/api/auth', authRouter);
app.use('/api/officer/terms', termsRouter);
app.use('/api/officer/members', membersRouter);
app.use('/api/officer/expenses', expensesRouter);
app.use('/api/officer/reports', reportsRouter);
app.use('/api/officer/fees', feesRouter);
app.use('/api/officer/events', eventsRouter);
app.use('/api/officer/penalties', penaltiesRouter);
app.use('/api/officer/content', contentRouter);
app.use('/api/officer/overview', overviewRouter);

app.use(errorMiddleware);

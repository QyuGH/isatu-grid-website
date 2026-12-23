import { NextFunction, Request, Response } from 'express';
import { sendError, sendSuccess } from '../../utils/response.js';
import {
  generateReport,
  getReportDetail,
  getReports,
  previewReportRange,
} from './reports.service.js';

export async function listReports(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const reports = await getReports();
    sendSuccess(res, reports);
  } catch (err) {
    next(err);
  }
}

export async function getReport(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const reportId = Number(req.params.reportId);
    if (!Number.isInteger(reportId) || reportId <= 0) {
      sendError(res, 'Invalid report ID', 400);
      return;
    }

    const detail = await getReportDetail(reportId);
    if (!detail) {
      sendError(res, 'Report not found', 404);
      return;
    }
    sendSuccess(res, detail);
  } catch (err) {
    next(err);
  }
}

export async function previewReport(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const startDate = String(req.query.startDate ?? '');
    const endDate = String(req.query.endDate ?? '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate) || !/^\d{4}-\d{2}-\d{2}$/.test(endDate)) {
      sendError(res, 'Valid startDate and endDate are required', 400);
      return;
    }
    if (endDate < startDate) {
      sendError(res, 'End date must be on or after start date', 400);
      return;
    }

    const preview = await previewReportRange(startDate, endDate);
    sendSuccess(res, preview);
  } catch (err) {
    next(err);
  }
}

export async function createReport(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { startDate, endDate } = req.body as { startDate: string; endDate: string };
    const result = await generateReport(startDate, endDate, req.auth!.userId);
    if (result === 'no_active_term') {
      sendError(res, 'No active term found', 400);
      return;
    }
    if (result === 'no_expenses') {
      sendError(res, 'No approved expenses found in this date range', 400);
      return;
    }
    sendSuccess(res, result, 201);
  } catch (err) {
    next(err);
  }
}

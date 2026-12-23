import {
  createFrozenReport,
  findAllReports,
  findApprovedExpensesInRange,
  findReportById,
  ReportSummaryRow,
} from './reports.model.js';

export interface ReportSummaryResponse {
  reportId: number;
  termId: number;
  termName: string;
  dateRangeStart: string;
  dateRangeEnd: string;
  totalAmount: number;
  generatedByName: string | null;
  generatedAt: string;
}

function mapReport(row: ReportSummaryRow): ReportSummaryResponse {
  return {
    reportId: Number(row.report_id),
    termId: Number(row.term_id),
    termName: row.term_name,
    dateRangeStart: row.date_range_start,
    dateRangeEnd: row.date_range_end,
    totalAmount: Number(row.total_amount),
    generatedByName: row.generated_by_name,
    generatedAt: row.generated_at,
  };
}

export async function getReports(): Promise<ReportSummaryResponse[]> {
  const rows = await findAllReports();
  return rows.map(mapReport);
}

export async function getReportDetail(reportId: number) {
  const data = await findReportById(reportId);
  if (!data) {
    return null;
  }

  return {
    report: mapReport(data.report),
    items: data.items.map((item) => ({
      lineItemId: Number(item.line_item_id),
      description: item.description,
      amount: Number(item.amount),
      category: item.category,
      dateIncurred: item.date_incurred,
    })),
  };
}

export async function previewReportRange(startDate: string, endDate: string) {
  const rows = await findApprovedExpensesInRange(startDate, endDate);
  const items = rows.map((row) => ({
    expenseId: Number(row.expense_id),
    description: row.description,
    amount: Number(row.amount),
    category: row.category,
    dateIncurred: row.date_incurred,
  }));
  const totalAmount = items.reduce((sum, item) => sum + item.amount, 0);
  return { items, totalAmount };
}

export async function generateReport(startDate: string, endDate: string, generatedBy: number) {
  return createFrozenReport(startDate, endDate, generatedBy);
}

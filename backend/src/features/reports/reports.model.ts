import { pool } from '../../config/database.js';

export interface ReportSummaryRow {
  report_id: number;
  term_id: number;
  term_name: string;
  date_range_start: string;
  date_range_end: string;
  total_amount: string;
  generated_by_name: string | null;
  generated_at: string;
}

export interface ReportLineItemRow {
  line_item_id: number;
  description: string;
  amount: string;
  category: string | null;
  date_incurred: string;
}

export interface ApprovedExpenseForReportRow {
  expense_id: number;
  description: string;
  amount: string;
  category: string | null;
  date_incurred: string;
}

export async function findAllReports(): Promise<ReportSummaryRow[]> {
  const result = await pool.query<ReportSummaryRow>(
    `SELECT r.report_id, r.term_id, t.name AS term_name,
            r.date_range_start::text, r.date_range_end::text,
            r.total_amount::text, r.generated_at::text,
            CONCAT(u.first_name, ' ', u.last_name) AS generated_by_name
     FROM liquidation_report r
     JOIN term t ON t.term_id = r.term_id
     LEFT JOIN app_user u ON u.user_id = r.generated_by
     ORDER BY r.generated_at DESC, r.report_id DESC`
  );
  return result.rows;
}

export async function findReportById(
  reportId: number
): Promise<{ report: ReportSummaryRow; items: ReportLineItemRow[] } | null> {
  const reportResult = await pool.query<ReportSummaryRow>(
    `SELECT r.report_id, r.term_id, t.name AS term_name,
            r.date_range_start::text, r.date_range_end::text,
            r.total_amount::text, r.generated_at::text,
            CONCAT(u.first_name, ' ', u.last_name) AS generated_by_name
     FROM liquidation_report r
     JOIN term t ON t.term_id = r.term_id
     LEFT JOIN app_user u ON u.user_id = r.generated_by
     WHERE r.report_id = $1`,
    [reportId]
  );

  const report = reportResult.rows[0];
  if (!report) {
    return null;
  }

  const itemsResult = await pool.query<ReportLineItemRow>(
    `SELECT line_item_id, description, amount::text, category, date_incurred::text
     FROM liquidation_line_item
     WHERE report_id = $1
     ORDER BY date_incurred DESC, line_item_id ASC`,
    [reportId]
  );

  return { report, items: itemsResult.rows };
}

export async function findApprovedExpensesInRange(
  startDate: string,
  endDate: string
): Promise<ApprovedExpenseForReportRow[]> {
  const result = await pool.query<ApprovedExpenseForReportRow>(
    `SELECT e.expense_id, e.description, e.amount::text, e.category, e.date_incurred::text
     FROM expense e
     JOIN term t ON t.term_id = e.term_id AND t.is_active = TRUE
     WHERE e.status = 'approved'
       AND e.date_incurred >= $1
       AND e.date_incurred <= $2
     ORDER BY e.date_incurred DESC, e.expense_id ASC`,
    [startDate, endDate]
  );
  return result.rows;
}

export async function createFrozenReport(
  startDate: string,
  endDate: string,
  generatedBy: number
): Promise<{ reportId: number } | 'no_active_term' | 'no_expenses'> {
  const termResult = await pool.query<{ term_id: number }>(
    'SELECT term_id FROM term WHERE is_active = TRUE LIMIT 1'
  );
  const activeTerm = termResult.rows[0];
  if (!activeTerm) {
    return 'no_active_term';
  }

  const expenses = await findApprovedExpensesInRange(startDate, endDate);
  if (expenses.length === 0) {
    return 'no_expenses';
  }

  const totalAmount = expenses.reduce((sum, item) => sum + Number(item.amount), 0);

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const reportResult = await client.query<{ report_id: number }>(
      `INSERT INTO liquidation_report (term_id, date_range_start, date_range_end, total_amount, generated_by)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING report_id`,
      [activeTerm.term_id, startDate, endDate, totalAmount, generatedBy]
    );
    const reportId = reportResult.rows[0].report_id;

    for (const exp of expenses) {
      await client.query(
        `INSERT INTO liquidation_line_item (report_id, source_expense_id, description, amount, category, date_incurred)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [reportId, exp.expense_id, exp.description, exp.amount, exp.category, exp.date_incurred]
      );
    }

    await client.query('COMMIT');
    return { reportId: Number(reportId) };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

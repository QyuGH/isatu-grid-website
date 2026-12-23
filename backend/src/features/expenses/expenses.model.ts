import { pool } from '../../config/database.js';

export interface ExpenseRow {
  expense_id: number;
  description: string;
  amount: string;
  category: string | null;
  occasion: string | null;
  date_incurred: string;
  receipt_image_url: string | null;
  status: 'pending' | 'approved' | 'rejected';
  entered_by_name: string | null;
  approved_by_name: string | null;
}

export async function findActiveTermExpenses(): Promise<ExpenseRow[]> {
  const result = await pool.query<ExpenseRow>(
    `SELECT e.expense_id, e.description, e.amount::text, e.category, e.occasion,
            e.date_incurred::text, e.receipt_image_url, e.status,
            CONCAT(eu.first_name, ' ', eu.last_name) AS entered_by_name,
            CASE WHEN au.user_id IS NOT NULL THEN CONCAT(au.first_name, ' ', au.last_name) ELSE NULL END AS approved_by_name
     FROM expense e
     JOIN term t ON t.term_id = e.term_id AND t.is_active = TRUE
     LEFT JOIN app_user eu ON eu.user_id = e.entered_by
     LEFT JOIN app_user au ON au.user_id = e.approved_by
     ORDER BY e.date_incurred DESC, e.expense_id DESC`
  );
  return result.rows;
}

export async function insertExpense(input: {
  description: string;
  amount: number;
  category: string;
  occasion: string;
  dateIncurred: string;
  receiptImageUrl: string | null;
  enteredBy: number;
}): Promise<ExpenseRow | null> {
  const termResult = await pool.query<{ term_id: number }>(
    'SELECT term_id FROM term WHERE is_active = TRUE LIMIT 1'
  );
  const activeTerm = termResult.rows[0];
  if (!activeTerm) {
    return null;
  }

  const result = await pool.query<{ expense_id: number }>(
    `INSERT INTO expense (description, amount, category, occasion, date_incurred, receipt_image_url, entered_by, status, term_id)
     VALUES ($1, $2, $3, $4, $5, $6, $7, 'pending', $8)
     RETURNING expense_id`,
    [
      input.description,
      input.amount,
      input.category,
      input.occasion || null,
      input.dateIncurred,
      input.receiptImageUrl,
      input.enteredBy,
      activeTerm.term_id,
    ]
  );

  const rows = await findActiveTermExpenses();
  return rows.find((r) => Number(r.expense_id) === Number(result.rows[0].expense_id)) ?? null;
}

export async function updateExpenseById(
  expenseId: number,
  input: {
    description: string;
    amount: number;
    category: string;
    occasion: string;
    dateIncurred: string;
    receiptImageUrl?: string | null;
  }
): Promise<boolean> {
  const result = await pool.query(
    `UPDATE expense
     SET description = $1,
         amount = $2,
         category = $3,
         occasion = $4,
         date_incurred = $5,
         receipt_image_url = COALESCE($6, receipt_image_url)
     WHERE expense_id = $7`,
    [
      input.description,
      input.amount,
      input.category,
      input.occasion || null,
      input.dateIncurred,
      input.receiptImageUrl ?? null,
      expenseId,
    ]
  );
  return (result.rowCount ?? 0) > 0;
}

export async function updateExpenseStatusById(
  expenseId: number,
  status: 'approved' | 'rejected',
  approvedBy: number
): Promise<boolean> {
  const result = await pool.query(
    `UPDATE expense
     SET status = $1,
         approved_by = $2
     WHERE expense_id = $3 AND status = 'pending'`,
    [status, approvedBy, expenseId]
  );
  return (result.rowCount ?? 0) > 0;
}

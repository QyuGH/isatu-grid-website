import { pool } from '../../config/database.js';

export interface FeeSummaryRow {
  fee_id: number;
  term_id: number;
  term_name: string;
  name: string;
  amount: string;
  is_mandatory: boolean;
  total_active_students: string;
  fully_paid_count: string;
}

export interface FeeRosterRow {
  user_id: number;
  first_name: string;
  last_name: string;
  id_number: string;
  year_level: number | null;
  section: string | null;
  paid_amount: string;
}

export interface PaymentHistoryRow {
  payment_id: number;
  amount: string;
  date_paid: string;
  recorded_by_name: string | null;
}

export async function findActiveTermFees(): Promise<FeeSummaryRow[]> {
  const result = await pool.query<FeeSummaryRow>(
    `SELECT f.fee_id, f.term_id, t.name AS term_name, f.name, f.amount::text, f.is_mandatory,
            (SELECT COUNT(*) FROM app_user WHERE is_active = TRUE)::text AS total_active_students,
            (
              SELECT COUNT(*)
              FROM app_user u
              WHERE u.is_active = TRUE
                AND COALESCE((
                  SELECT SUM(p.amount)
                  FROM payment p
                  WHERE p.fee_id = f.fee_id AND p.user_id = u.user_id
                ), 0) >= f.amount
            )::text AS fully_paid_count
     FROM fee f
     JOIN term t ON t.term_id = f.term_id AND t.is_active = TRUE
     ORDER BY f.fee_id DESC`
  );
  return result.rows;
}

export async function insertFee(
  name: string,
  amount: number,
  isMandatory: boolean,
  createdBy: number
): Promise<number | null> {
  const termResult = await pool.query<{ term_id: number }>(
    'SELECT term_id FROM term WHERE is_active = TRUE LIMIT 1'
  );
  const activeTerm = termResult.rows[0];
  if (!activeTerm) {
    return null;
  }

  const result = await pool.query<{ fee_id: number }>(
    `INSERT INTO fee (term_id, name, amount, is_mandatory, created_by)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING fee_id`,
    [activeTerm.term_id, name, amount, isMandatory, createdBy]
  );
  return Number(result.rows[0].fee_id);
}

export async function updateFeeById(
  feeId: number,
  name: string,
  amount: number,
  isMandatory: boolean
): Promise<boolean> {
  const result = await pool.query(
    `UPDATE fee
     SET name = $1, amount = $2, is_mandatory = $3
     WHERE fee_id = $4`,
    [name, amount, isMandatory, feeId]
  );
  return (result.rowCount ?? 0) > 0;
}

export async function findFeeById(feeId: number): Promise<FeeSummaryRow | null> {
  const rows = await findActiveTermFees();
  return rows.find((r) => Number(r.fee_id) === feeId) ?? null;
}

export async function findFeeRoster(feeId: number): Promise<FeeRosterRow[]> {
  const result = await pool.query<FeeRosterRow>(
    `SELECT u.user_id, u.first_name, u.last_name, u.id_number, u.year_level, u.section,
            COALESCE(SUM(p.amount), 0)::text AS paid_amount
     FROM app_user u
     LEFT JOIN payment p ON p.user_id = u.user_id AND p.fee_id = $1
     WHERE u.is_active = TRUE
     GROUP BY u.user_id
     ORDER BY u.last_name ASC, u.first_name ASC`,
    [feeId]
  );
  return result.rows;
}

export async function findStudentPaymentHistory(
  feeId: number,
  userId: number
): Promise<PaymentHistoryRow[]> {
  const result = await pool.query<PaymentHistoryRow>(
    `SELECT p.payment_id, p.amount::text, p.date_paid::text,
            CONCAT(u.first_name, ' ', u.last_name) AS recorded_by_name
     FROM payment p
     LEFT JOIN app_user u ON u.user_id = p.recorded_by
     WHERE p.fee_id = $1 AND p.user_id = $2
     ORDER BY p.date_paid DESC, p.payment_id DESC`,
    [feeId, userId]
  );
  return result.rows;
}

export async function insertPayment(
  feeId: number,
  userId: number,
  amount: number,
  datePaid: string,
  recordedBy: number
): Promise<number> {
  const result = await pool.query<{ payment_id: number }>(
    `INSERT INTO payment (fee_id, user_id, amount, date_paid, recorded_by)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING payment_id`,
    [feeId, userId, amount, datePaid, recordedBy]
  );
  return Number(result.rows[0].payment_id);
}

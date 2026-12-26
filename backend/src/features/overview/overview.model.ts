import { pool } from '../../config/database.js';

export interface OverviewStatsRow {
  total_collected: string;
  approved_expenses_total: string;
  pending_expenses_count: string;
  active_sessions_count: string;
  active_penalties_count: string;
  active_members_count: string;
}

export interface OverviewSessionRow {
  session_id: number;
  event_id: number;
  event_title: string;
  label: string;
  start_time: string;
  end_time: string;
}

export interface OverviewPendingExpenseRow {
  expense_id: number;
  description: string;
  amount: string;
  date_incurred: string;
  entered_by_name: string | null;
}

export interface OverviewPaymentRow {
  payment_id: number;
  student_name: string;
  fee_name: string;
  amount: string;
  date_paid: string;
}

export async function findOverviewData() {
  const statsResult = await pool.query<OverviewStatsRow>(
    `SELECT
       COALESCE((
         SELECT SUM(p.amount)
         FROM payment p
         JOIN fee f ON f.fee_id = p.fee_id
         JOIN term t ON t.term_id = f.term_id AND t.is_active = TRUE
       ), 0)::text AS total_collected,
       COALESCE((
         SELECT SUM(e.amount)
         FROM expense e
         JOIN term t ON t.term_id = e.term_id AND t.is_active = TRUE
         WHERE e.status = 'approved'
       ), 0)::text AS approved_expenses_total,
       (
         SELECT COUNT(*)
         FROM expense e
         JOIN term t ON t.term_id = e.term_id AND t.is_active = TRUE
         WHERE e.status = 'pending'
       )::text AS pending_expenses_count,
       (
         SELECT COUNT(*)
         FROM attendance_session s
         JOIN event ev ON ev.event_id = s.event_id
         JOIN term t ON t.term_id = ev.term_id AND t.is_active = TRUE
         WHERE now() >= s.start_time AND now() <= s.end_time
       )::text AS active_sessions_count,
       (
         SELECT COUNT(*)
         FROM penalty p
         JOIN term t ON t.term_id = p.term_id AND t.is_active = TRUE
         WHERE p.status = 'active'
       )::text AS active_penalties_count,
       (
         SELECT COUNT(*)
         FROM app_user
         WHERE is_active = TRUE
       )::text AS active_members_count`
  );

  const sessionsResult = await pool.query<OverviewSessionRow>(
    `SELECT s.session_id, s.event_id, ev.title AS event_title, s.label,
            s.start_time::text, s.end_time::text
     FROM attendance_session s
     JOIN event ev ON ev.event_id = s.event_id
     JOIN term t ON t.term_id = ev.term_id AND t.is_active = TRUE
     WHERE s.end_time >= now()
     ORDER BY s.start_time ASC
     LIMIT 5`
  );

  const pendingExpensesResult = await pool.query<OverviewPendingExpenseRow>(
    `SELECT e.expense_id, e.description, e.amount::text, e.date_incurred::text,
            CONCAT(u.first_name, ' ', u.last_name) AS entered_by_name
     FROM expense e
     JOIN term t ON t.term_id = e.term_id AND t.is_active = TRUE
     LEFT JOIN app_user u ON u.user_id = e.entered_by
     WHERE e.status = 'pending'
     ORDER BY e.date_incurred DESC, e.expense_id DESC
     LIMIT 5`
  );

  const paymentsResult = await pool.query<OverviewPaymentRow>(
    `SELECT p.payment_id,
            CONCAT(u.first_name, ' ', u.last_name) AS student_name,
            f.name AS fee_name,
            p.amount::text,
            p.date_paid::text
     FROM payment p
     JOIN fee f ON f.fee_id = p.fee_id
     JOIN term t ON t.term_id = f.term_id AND t.is_active = TRUE
     JOIN app_user u ON u.user_id = p.user_id
     ORDER BY p.date_paid DESC, p.payment_id DESC
     LIMIT 5`
  );

  return {
    stats: statsResult.rows[0],
    sessions: sessionsResult.rows,
    pendingExpenses: pendingExpensesResult.rows,
    recentPayments: paymentsResult.rows,
  };
}

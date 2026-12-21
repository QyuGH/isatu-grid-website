import { pool } from '../../config/database.js';

export interface TermRow {
  term_id: number;
  name: string;
  start_date: string;
  end_date: string;
  is_active: boolean;
}

export async function findAllTerms(): Promise<TermRow[]> {
  const result = await pool.query<TermRow>(
    `SELECT term_id, name, start_date::text, end_date::text, is_active
     FROM term
     ORDER BY is_active DESC, start_date DESC`
  );
  return result.rows;
}

export async function insertTerm(
  name: string,
  startDate: string,
  endDate: string
): Promise<TermRow> {
  const result = await pool.query<TermRow>(
    `INSERT INTO term (name, start_date, end_date, is_active)
     VALUES ($1, $2, $3, FALSE)
     RETURNING term_id, name, start_date::text, end_date::text, is_active`,
    [name, startDate, endDate]
  );
  return result.rows[0];
}

export async function setTermActiveById(termId: number): Promise<TermRow | null> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('UPDATE term SET is_active = FALSE WHERE is_active = TRUE');
    const result = await client.query<TermRow>(
      `UPDATE term
       SET is_active = TRUE
       WHERE term_id = $1
       RETURNING term_id, name, start_date::text, end_date::text, is_active`,
      [termId]
    );
    await client.query('COMMIT');
    return result.rows[0] ?? null;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

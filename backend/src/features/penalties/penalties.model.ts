import { pool } from '../../config/database.js';

export interface PenaltyRow {
  penalty_id: number;
  user_id: number;
  student_first_name: string;
  student_last_name: string;
  student_id_number: string;
  student_year_level: number | null;
  student_section: string | null;
  level_id: number;
  level_name: string;
  level_description: string | null;
  reason: string | null;
  date_issued: string;
  status: 'active' | 'resolved';
  issued_by_name: string | null;
  resolved_by_name: string | null;
}

export interface PenaltyLevelRow {
  level_id: number;
  level_name: string;
  description: string | null;
  requirements: string[];
}

export async function findActiveTermPenalties(): Promise<PenaltyRow[]> {
  const result = await pool.query<PenaltyRow>(
    `SELECT p.penalty_id, p.user_id,
            su.first_name AS student_first_name, su.last_name AS student_last_name,
            su.id_number AS student_id_number, su.year_level AS student_year_level,
            su.section AS student_section,
            p.level_id, pl.level_name, pl.description AS level_description,
            p.reason, p.date_issued::text, p.status,
            CONCAT(iu.first_name, ' ', iu.last_name) AS issued_by_name,
            CASE WHEN ru.user_id IS NOT NULL THEN CONCAT(ru.first_name, ' ', ru.last_name) ELSE NULL END AS resolved_by_name
     FROM penalty p
     JOIN term t ON t.term_id = p.term_id AND t.is_active = TRUE
     JOIN app_user su ON su.user_id = p.user_id
     JOIN penalty_level pl ON pl.level_id = p.level_id
     LEFT JOIN app_user iu ON iu.user_id = p.issued_by
     LEFT JOIN app_user ru ON ru.user_id = p.resolved_by
     ORDER BY p.date_issued DESC, p.penalty_id DESC`
  );
  return result.rows;
}

export async function findPenaltyLevels(): Promise<PenaltyLevelRow[]> {
  const result = await pool.query<PenaltyLevelRow>(
    `SELECT pl.level_id, pl.level_name, pl.description,
            COALESCE(ARRAY_AGG(rr.description ORDER BY rr.requirement_id) FILTER (WHERE rr.requirement_id IS NOT NULL), '{}') AS requirements
     FROM penalty_level pl
     LEFT JOIN remediation_requirement rr ON rr.level_id = pl.level_id
     GROUP BY pl.level_id
     ORDER BY pl.level_id ASC`
  );
  return result.rows;
}

export async function insertPenalty(
  userId: number,
  levelId: number,
  reason: string,
  issuedBy: number
): Promise<number | null> {
  const termResult = await pool.query<{ term_id: number }>(
    'SELECT term_id FROM term WHERE is_active = TRUE LIMIT 1'
  );
  const activeTerm = termResult.rows[0];
  if (!activeTerm) {
    return null;
  }

  const result = await pool.query<{ penalty_id: number }>(
    `INSERT INTO penalty (user_id, level_id, term_id, reason, status, issued_by)
     VALUES ($1, $2, $3, $4, 'active', $5)
     RETURNING penalty_id`,
    [userId, levelId, activeTerm.term_id, reason, issuedBy]
  );
  return Number(result.rows[0].penalty_id);
}

export async function resolvePenaltyById(penaltyId: number, resolvedBy: number): Promise<boolean> {
  const result = await pool.query(
    `UPDATE penalty
     SET status = 'resolved',
         resolved_by = $1
     WHERE penalty_id = $2 AND status = 'active'`,
    [resolvedBy, penaltyId]
  );
  return (result.rowCount ?? 0) > 0;
}

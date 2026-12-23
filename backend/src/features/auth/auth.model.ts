import { pool } from '../../config/database.js';

export interface UserAuthRow {
  user_id: number;
  email: string;
  password_hash: string;
  first_name: string;
  last_name: string;
  is_active: boolean;
}

export async function findUserByIdNumber(idNumber: string): Promise<UserAuthRow | null> {
  const result = await pool.query<UserAuthRow>(
    `SELECT user_id, email, password_hash, first_name, last_name, is_active
     FROM app_user
     WHERE id_number = $1`,
    [idNumber]
  );
  return result.rows[0] ?? null;
}

export async function findUserById(userId: number): Promise<UserAuthRow | null> {
  const result = await pool.query<UserAuthRow>(
    `SELECT user_id, email, password_hash, first_name, last_name, is_active
     FROM app_user
     WHERE user_id = $1`,
    [userId]
  );
  return result.rows[0] ?? null;
}

export async function hasActiveOfficerPosition(userId: number): Promise<boolean> {
  const result = await pool.query<{ exists: boolean }>(
    `SELECT (
       EXISTS (
         SELECT 1
         FROM app_user
         WHERE user_id = $1 AND is_active = TRUE AND access_role = 'master'
       )
       OR EXISTS (
         SELECT 1
         FROM officer_position op
         JOIN term t ON t.term_id = op.term_id
         WHERE op.user_id = $1 AND t.is_active = TRUE
       )
     ) AS exists`,
    [userId]
  );
  return result.rows[0]?.exists ?? false;
}

import { pool } from '../../config/database.js';

export interface MemberRow {
  user_id: number;
  email: string;
  id_number: string;
  first_name: string;
  last_name: string;
  year_level: number | null;
  section: string | null;
  is_active: boolean;
  position: string | null;
}

export interface NewMemberRecord {
  email: string;
  passwordHash: string;
  idNumber: string;
  firstName: string;
  lastName: string;
  yearLevel: number;
  section: string;
  qrToken: string;
}

export async function findAllMembers(): Promise<MemberRow[]> {
  const result = await pool.query<MemberRow>(
    `SELECT u.user_id, u.email, u.id_number, u.first_name, u.last_name, u.year_level,
            u.section, u.is_active, op.position
     FROM app_user u
     LEFT JOIN term t ON t.is_active = TRUE
     LEFT JOIN officer_position op ON op.user_id = u.user_id AND op.term_id = t.term_id
     ORDER BY u.last_name ASC, u.first_name ASC`
  );
  return result.rows;
}

export async function findExistingIdentifiers(
  idNumbers: string[],
  emails: string[],
  excludeUserId?: number
): Promise<{ idNumbers: Set<string>; emails: Set<string> }> {
  if (idNumbers.length === 0 && emails.length === 0) {
    return { idNumbers: new Set(), emails: new Set() };
  }

  const result = await pool.query<{ id_number: string; email: string }>(
    `SELECT id_number, email
     FROM app_user
     WHERE (id_number = ANY($1) OR email = ANY($2))
       AND ($3::bigint IS NULL OR user_id <> $3)`,
    [idNumbers, emails, excludeUserId ?? null]
  );

  return {
    idNumbers: new Set(result.rows.map((r) => r.id_number)),
    emails: new Set(result.rows.map((r) => r.email)),
  };
}

export async function insertMember(record: NewMemberRecord): Promise<MemberRow> {
  const result = await pool.query<MemberRow>(
    `INSERT INTO app_user (email, password_hash, id_number, first_name, last_name, year_level, section, qr_token)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING user_id, email, id_number, first_name, last_name, year_level, section, is_active, NULL::text AS position`,
    [
      record.email,
      record.passwordHash,
      record.idNumber,
      record.firstName,
      record.lastName,
      record.yearLevel,
      record.section,
      record.qrToken,
    ]
  );
  return result.rows[0];
}

export async function insertMembersBulk(records: NewMemberRecord[]): Promise<number> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    for (const record of records) {
      await client.query(
        `INSERT INTO app_user (email, password_hash, id_number, first_name, last_name, year_level, section, qr_token)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          record.email,
          record.passwordHash,
          record.idNumber,
          record.firstName,
          record.lastName,
          record.yearLevel,
          record.section,
          record.qrToken,
        ]
      );
    }
    await client.query('COMMIT');
    return records.length;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function updateMemberById(
  userId: number,
  firstName: string,
  lastName: string,
  idNumber: string,
  email: string,
  yearLevel: number,
  section: string
): Promise<MemberRow | null> {
  const result = await pool.query<MemberRow>(
    `UPDATE app_user
     SET first_name = $1, last_name = $2, id_number = $3, email = $4, year_level = $5, section = $6
     WHERE user_id = $7
     RETURNING user_id, email, id_number, first_name, last_name, year_level, section, is_active, NULL::text AS position`,
    [firstName, lastName, idNumber, email, yearLevel, section, userId]
  );
  return result.rows[0] ?? null;
}

export async function updateMemberStatusById(
  userId: number,
  isActive: boolean
): Promise<MemberRow | null> {
  const result = await pool.query<MemberRow>(
    `UPDATE app_user
     SET is_active = $1
     WHERE user_id = $2
     RETURNING user_id, email, id_number, first_name, last_name, year_level, section, is_active, NULL::text AS position`,
    [isActive, userId]
  );
  return result.rows[0] ?? null;
}

export async function setOfficerPositionForActiveTerm(
  userId: number,
  position: string
): Promise<'ok' | 'no_active_term' | 'user_not_found'> {
  const userCheck = await pool.query('SELECT 1 FROM app_user WHERE user_id = $1', [userId]);
  if (userCheck.rows.length === 0) {
    return 'user_not_found';
  }

  const termResult = await pool.query<{ term_id: number }>(
    'SELECT term_id FROM term WHERE is_active = TRUE LIMIT 1'
  );
  const activeTerm = termResult.rows[0];
  if (!activeTerm) {
    return 'no_active_term';
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('DELETE FROM officer_position WHERE user_id = $1 AND term_id = $2', [
      userId,
      activeTerm.term_id,
    ]);
    if (position.length > 0) {
      await client.query(
        'INSERT INTO officer_position (user_id, term_id, position) VALUES ($1, $2, $3)',
        [userId, activeTerm.term_id, position]
      );
    }
    await client.query('COMMIT');
    return 'ok';
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

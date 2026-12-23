import { pool } from '../../config/database.js';

export interface EventRow {
  event_id: number;
  term_id: number;
  title: string;
  description: string | null;
  start_date: string;
  end_date: string;
  location: string | null;
  image_url: string | null;
  related_announcement_id: number | null;
  session_count: string;
}

export interface AnnouncementOptionRow {
  announcement_id: number;
  title: string;
}

export interface SessionRow {
  session_id: number;
  event_id: number;
  label: string;
  start_time: string;
  end_time: string;
  attendee_count: string;
}

export interface AttendeeRow {
  attendance_id: number;
  user_id: number;
  first_name: string;
  last_name: string;
  id_number: string;
  year_level: number | null;
  section: string | null;
  scanned_at: string;
  scanned_by_name: string | null;
}

export async function findActiveTermEvents(): Promise<EventRow[]> {
  const result = await pool.query<EventRow>(
    `SELECT e.event_id, e.term_id, e.title, e.description,
            e.start_date::text, e.end_date::text, e.location, e.image_url,
            e.related_announcement_id,
            (SELECT COUNT(*) FROM attendance_session s WHERE s.event_id = e.event_id)::text AS session_count
     FROM event e
     JOIN term t ON t.term_id = e.term_id AND t.is_active = TRUE
     ORDER BY e.start_date DESC, e.event_id DESC`
  );
  return result.rows;
}

export async function findAnnouncementOptions(): Promise<AnnouncementOptionRow[]> {
  const result = await pool.query<AnnouncementOptionRow>(
    `SELECT announcement_id, title
     FROM announcement
     ORDER BY created_at DESC`
  );
  return result.rows;
}

export async function findEventById(eventId: number): Promise<EventRow | null> {
  const result = await pool.query<EventRow>(
    `SELECT e.event_id, e.term_id, e.title, e.description,
            e.start_date::text, e.end_date::text, e.location, e.image_url,
            e.related_announcement_id,
            (SELECT COUNT(*) FROM attendance_session s WHERE s.event_id = e.event_id)::text AS session_count
     FROM event e
     WHERE e.event_id = $1`,
    [eventId]
  );
  return result.rows[0] ?? null;
}

export async function insertEvent(input: {
  title: string;
  description: string;
  startDate: string;
  endDate: string;
  location: string;
  imageUrl: string | null;
  relatedAnnouncementId: number | null;
  createdBy: number;
}): Promise<number | null> {
  const termResult = await pool.query<{ term_id: number }>(
    'SELECT term_id FROM term WHERE is_active = TRUE LIMIT 1'
  );
  const activeTerm = termResult.rows[0];
  if (!activeTerm) {
    return null;
  }

  const result = await pool.query<{ event_id: number }>(
    `INSERT INTO event (term_id, title, description, start_date, end_date, location, image_url, related_announcement_id, created_by)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     RETURNING event_id`,
    [
      activeTerm.term_id,
      input.title,
      input.description || null,
      input.startDate,
      input.endDate,
      input.location || null,
      input.imageUrl,
      input.relatedAnnouncementId,
      input.createdBy,
    ]
  );
  return Number(result.rows[0].event_id);
}

export async function updateEventById(
  eventId: number,
  input: {
    title: string;
    description: string;
    startDate: string;
    endDate: string;
    location: string;
    imageUrl?: string | null;
    relatedAnnouncementId: number | null;
  }
): Promise<boolean> {
  const result = await pool.query(
    `UPDATE event
     SET title = $1,
         description = $2,
         start_date = $3,
         end_date = $4,
         location = $5,
         image_url = COALESCE($6, image_url),
         related_announcement_id = $7
     WHERE event_id = $8`,
    [
      input.title,
      input.description || null,
      input.startDate,
      input.endDate,
      input.location || null,
      input.imageUrl ?? null,
      input.relatedAnnouncementId,
      eventId,
    ]
  );
  return (result.rowCount ?? 0) > 0;
}

export async function findSessionsByEventId(eventId: number): Promise<SessionRow[]> {
  const result = await pool.query<SessionRow>(
    `SELECT s.session_id, s.event_id, s.label, s.start_time::text, s.end_time::text,
            (SELECT COUNT(*) FROM attendance a WHERE a.session_id = s.session_id)::text AS attendee_count
     FROM attendance_session s
     WHERE s.event_id = $1
     ORDER BY s.start_time ASC`,
    [eventId]
  );
  return result.rows;
}

export async function findSessionById(sessionId: number): Promise<SessionRow | null> {
  const result = await pool.query<SessionRow>(
    `SELECT s.session_id, s.event_id, s.label, s.start_time::text, s.end_time::text,
            (SELECT COUNT(*) FROM attendance a WHERE a.session_id = s.session_id)::text AS attendee_count
     FROM attendance_session s
     WHERE s.session_id = $1`,
    [sessionId]
  );
  return result.rows[0] ?? null;
}

export async function insertSession(
  eventId: number,
  label: string,
  startTime: string,
  endTime: string,
  openedBy: number
): Promise<number> {
  const result = await pool.query<{ session_id: number }>(
    `INSERT INTO attendance_session (event_id, label, start_time, end_time, opened_by)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING session_id`,
    [eventId, label, startTime, endTime, openedBy]
  );
  return Number(result.rows[0].session_id);
}

export async function updateSessionTimesWithLog(
  sessionId: number,
  newStartTime: string,
  newEndTime: string,
  changedBy: number
): Promise<boolean> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const existing = await client.query<{ start_time: string; end_time: string }>(
      'SELECT start_time::text, end_time::text FROM attendance_session WHERE session_id = $1',
      [sessionId]
    );
    const current = existing.rows[0];
    if (!current) {
      await client.query('ROLLBACK');
      return false;
    }

    await client.query(
      `INSERT INTO session_time_log (session_id, old_start_time, old_end_time, new_start_time, new_end_time, changed_by)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [sessionId, current.start_time, current.end_time, newStartTime, newEndTime, changedBy]
    );

    await client.query(
      `UPDATE attendance_session
       SET start_time = $1, end_time = $2
       WHERE session_id = $3`,
      [newStartTime, newEndTime, sessionId]
    );

    await client.query('COMMIT');
    return true;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function findAttendeesBySessionId(sessionId: number): Promise<AttendeeRow[]> {
  const result = await pool.query<AttendeeRow>(
    `SELECT a.attendance_id, u.user_id, u.first_name, u.last_name, u.id_number,
            u.year_level, u.section, a.scanned_at::text,
            CONCAT(su.first_name, ' ', su.last_name) AS scanned_by_name
     FROM attendance a
     JOIN app_user u ON u.user_id = a.user_id
     LEFT JOIN app_user su ON su.user_id = a.scanned_by
     WHERE a.session_id = $1
     ORDER BY a.scanned_at DESC`,
    [sessionId]
  );
  return result.rows;
}

export async function recordAttendanceScan(
  sessionId: number,
  qrToken: string,
  scannedBy: number
): Promise<
  | { status: 'recorded'; student: { firstName: string; lastName: string; idNumber: string } }
  | { status: 'duplicate'; student: { firstName: string; lastName: string; idNumber: string } }
  | { status: 'not_found' }
  | { status: 'inactive_student' }
> {
  const userResult = await pool.query<{
    user_id: number;
    first_name: string;
    last_name: string;
    id_number: string;
    is_active: boolean;
  }>(
    `SELECT user_id, first_name, last_name, id_number, is_active
     FROM app_user
     WHERE qr_token = $1`,
    [qrToken]
  );

  const student = userResult.rows[0];
  if (!student) {
    return { status: 'not_found' };
  }
  if (!student.is_active) {
    return { status: 'inactive_student' };
  }

  const existingScan = await pool.query(
    'SELECT 1 FROM attendance WHERE session_id = $1 AND user_id = $2',
    [sessionId, student.user_id]
  );
  if (existingScan.rows.length > 0) {
    return {
      status: 'duplicate',
      student: {
        firstName: student.first_name,
        lastName: student.last_name,
        idNumber: student.id_number,
      },
    };
  }

  await pool.query(
    `INSERT INTO attendance (session_id, user_id, scanned_by)
     VALUES ($1, $2, $3)`,
    [sessionId, student.user_id, scannedBy]
  );

  return {
    status: 'recorded',
    student: {
      firstName: student.first_name,
      lastName: student.last_name,
      idNumber: student.id_number,
    },
  };
}

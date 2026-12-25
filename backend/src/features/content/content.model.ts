import { pool } from '../../config/database.js';

export interface AnnouncementRow {
  announcement_id: number;
  title: string;
  body: string;
  posted_by_name: string | null;
  created_at: string;
}

export interface FacultyRow {
  faculty_id: number;
  full_name: string;
  title_position: string | null;
  bio: string | null;
}

export async function findAllAnnouncements(): Promise<AnnouncementRow[]> {
  const result = await pool.query<AnnouncementRow>(
    `SELECT a.announcement_id, a.title, a.body, a.created_at::text,
            CONCAT(u.first_name, ' ', u.last_name) AS posted_by_name
     FROM announcement a
     LEFT JOIN app_user u ON u.user_id = a.posted_by
     ORDER BY a.created_at DESC, a.announcement_id DESC`
  );
  return result.rows;
}

export async function insertAnnouncement(
  title: string,
  body: string,
  postedBy: number
): Promise<number> {
  const result = await pool.query<{ announcement_id: number }>(
    `INSERT INTO announcement (title, body, posted_by)
     VALUES ($1, $2, $3)
     RETURNING announcement_id`,
    [title, body, postedBy]
  );
  return Number(result.rows[0].announcement_id);
}

export async function updateAnnouncementById(
  announcementId: number,
  title: string,
  body: string
): Promise<boolean> {
  const result = await pool.query(
    `UPDATE announcement
     SET title = $1, body = $2
     WHERE announcement_id = $3`,
    [title, body, announcementId]
  );
  return (result.rowCount ?? 0) > 0;
}

export async function deleteAnnouncementById(
  announcementId: number
): Promise<'deleted' | 'linked_to_event' | 'not_found'> {
  const linked = await pool.query(
    'SELECT 1 FROM event WHERE related_announcement_id = $1 LIMIT 1',
    [announcementId]
  );
  if (linked.rows.length > 0) {
    return 'linked_to_event';
  }

  const result = await pool.query('DELETE FROM announcement WHERE announcement_id = $1', [
    announcementId,
  ]);
  return (result.rowCount ?? 0) > 0 ? 'deleted' : 'not_found';
}

export async function findAllFaculty(): Promise<FacultyRow[]> {
  const result = await pool.query<FacultyRow>(
    `SELECT faculty_id, full_name, title_position, bio
     FROM faculty
     ORDER BY
       CASE title_position
         WHEN 'IT Department Head' THEN 1
         WHEN 'GRID Adviser' THEN 2
         WHEN 'GRID Assistant Adviser' THEN 3
         WHEN 'IT Faculty' THEN 4
         ELSE 5
       END ASC,
       full_name ASC`
  );
  return result.rows;
}

export async function insertFaculty(
  fullName: string,
  titlePosition: string,
  bio: string,
  managedBy: number
): Promise<number> {
  const result = await pool.query<{ faculty_id: number }>(
    `INSERT INTO faculty (full_name, title_position, bio, managed_by)
     VALUES ($1, $2, $3, $4)
     RETURNING faculty_id`,
    [fullName, titlePosition, bio || null, managedBy]
  );
  return Number(result.rows[0].faculty_id);
}

export async function updateFacultyById(
  facultyId: number,
  fullName: string,
  titlePosition: string,
  bio: string
): Promise<boolean> {
  const result = await pool.query(
    `UPDATE faculty
     SET full_name = $1, title_position = $2, bio = $3
     WHERE faculty_id = $4`,
    [fullName, titlePosition, bio || null, facultyId]
  );
  return (result.rowCount ?? 0) > 0;
}

export async function deleteFacultyById(facultyId: number): Promise<boolean> {
  const result = await pool.query('DELETE FROM faculty WHERE faculty_id = $1', [facultyId]);
  return (result.rowCount ?? 0) > 0;
}

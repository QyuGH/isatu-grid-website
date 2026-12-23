import { uploadEventImage } from '../../config/storage.js';
import {
  EventRow,
  findActiveTermEvents,
  findAnnouncementOptions,
  findAttendeesBySessionId,
  findEventById,
  findSessionById,
  findSessionsByEventId,
  insertEvent,
  insertSession,
  recordAttendanceScan,
  SessionRow,
  updateEventById,
  updateSessionTimesWithLog,
} from './events.model.js';

export interface EventResponse {
  eventId: number;
  termId: number;
  title: string;
  description: string | null;
  startDate: string;
  endDate: string;
  location: string | null;
  imageUrl: string | null;
  relatedAnnouncementId: number | null;
  sessionCount: number;
}

export interface SessionResponse {
  sessionId: number;
  eventId: number;
  label: string;
  startTime: string;
  endTime: string;
  status: 'upcoming' | 'active' | 'expired';
  attendeeCount: number;
}

function mapEvent(row: EventRow): EventResponse {
  return {
    eventId: Number(row.event_id),
    termId: Number(row.term_id),
    title: row.title,
    description: row.description,
    startDate: row.start_date,
    endDate: row.end_date,
    location: row.location,
    imageUrl: row.image_url,
    relatedAnnouncementId: row.related_announcement_id ? Number(row.related_announcement_id) : null,
    sessionCount: Number(row.session_count),
  };
}

function computeSessionStatus(
  startTime: string,
  endTime: string
): 'upcoming' | 'active' | 'expired' {
  const now = Date.now();
  const start = new Date(startTime).getTime();
  const end = new Date(endTime).getTime();
  if (now < start) return 'upcoming';
  if (now > end) return 'expired';
  return 'active';
}

function mapSession(row: SessionRow): SessionResponse {
  return {
    sessionId: Number(row.session_id),
    eventId: Number(row.event_id),
    label: row.label,
    startTime: row.start_time,
    endTime: row.end_time,
    status: computeSessionStatus(row.start_time, row.end_time),
    attendeeCount: Number(row.attendee_count),
  };
}

export async function getEvents(): Promise<EventResponse[]> {
  const rows = await findActiveTermEvents();
  return rows.map(mapEvent);
}

export async function getAnnouncementOptions() {
  const rows = await findAnnouncementOptions();
  return rows.map((r) => ({
    announcementId: Number(r.announcement_id),
    title: r.title,
  }));
}

export async function getEventDetail(eventId: number) {
  const eventRow = await findEventById(eventId);
  if (!eventRow) return null;
  const sessionRows = await findSessionsByEventId(eventId);
  return {
    event: mapEvent(eventRow),
    sessions: sessionRows.map(mapSession),
  };
}

export async function createNewEvent(
  input: {
    title: string;
    description: string;
    startDate: string;
    endDate: string;
    location: string;
    relatedAnnouncementId: string;
  },
  createdBy: number,
  fileBuffer?: Buffer
): Promise<EventResponse | null> {
  const imageUrl = fileBuffer ? await uploadEventImage(fileBuffer) : null;
  const relatedId = input.relatedAnnouncementId ? Number(input.relatedAnnouncementId) : null;

  const eventId = await insertEvent({
    title: input.title,
    description: input.description,
    startDate: input.startDate,
    endDate: input.endDate,
    location: input.location,
    imageUrl,
    relatedAnnouncementId: relatedId && Number.isInteger(relatedId) ? relatedId : null,
    createdBy,
  });

  if (!eventId) return null;
  const row = await findEventById(eventId);
  return row ? mapEvent(row) : null;
}

export async function editEvent(
  eventId: number,
  input: {
    title: string;
    description: string;
    startDate: string;
    endDate: string;
    location: string;
    relatedAnnouncementId: string;
  },
  fileBuffer?: Buffer
): Promise<boolean> {
  const imageUrl = fileBuffer ? await uploadEventImage(fileBuffer) : undefined;
  const relatedId = input.relatedAnnouncementId ? Number(input.relatedAnnouncementId) : null;

  return updateEventById(eventId, {
    title: input.title,
    description: input.description,
    startDate: input.startDate,
    endDate: input.endDate,
    location: input.location,
    imageUrl,
    relatedAnnouncementId: relatedId && Number.isInteger(relatedId) ? relatedId : null,
  });
}

export async function addSession(
  eventId: number,
  label: string,
  startTime: string,
  endTime: string,
  openedBy: number
): Promise<SessionResponse | null> {
  const eventRow = await findEventById(eventId);
  if (!eventRow) return null;
  const sessionId = await insertSession(eventId, label, startTime, endTime, openedBy);
  const row = await findSessionById(sessionId);
  return row ? mapSession(row) : null;
}

export async function editSessionTimes(
  sessionId: number,
  startTime: string,
  endTime: string,
  changedBy: number
): Promise<boolean> {
  return updateSessionTimesWithLog(sessionId, startTime, endTime, changedBy);
}

export async function getSessionAttendees(sessionId: number) {
  const sessionRow = await findSessionById(sessionId);
  if (!sessionRow) return null;

  const eventRow = await findEventById(Number(sessionRow.event_id));
  const attendees = await findAttendeesBySessionId(sessionId);

  return {
    eventTitle: eventRow?.title ?? '',
    session: mapSession(sessionRow),
    attendees: attendees.map((a) => ({
      attendanceId: Number(a.attendance_id),
      userId: Number(a.user_id),
      firstName: a.first_name,
      lastName: a.last_name,
      idNumber: a.id_number,
      yearLevel: a.year_level,
      section: a.section,
      scannedAt: a.scanned_at,
      scannedByName: a.scanned_by_name,
    })),
  };
}

export async function scanStudentQr(sessionId: number, qrToken: string, scannedBy: number) {
  const sessionRow = await findSessionById(sessionId);
  if (!sessionRow) {
    return { error: 'Session not found', statusCode: 404 };
  }

  const status = computeSessionStatus(sessionRow.start_time, sessionRow.end_time);
  if (status !== 'active') {
    return { error: 'Session is not active', statusCode: 400 };
  }

  const result = await recordAttendanceScan(sessionId, qrToken, scannedBy);
  if (result.status === 'not_found') {
    return { error: 'Student QR code not found', statusCode: 404 };
  }
  if (result.status === 'inactive_student') {
    return { error: 'Student account is inactive', statusCode: 400 };
  }
  if (result.status === 'duplicate') {
    return {
      error: `${result.student.firstName} ${result.student.lastName} was already scanned`,
      statusCode: 409,
    };
  }

  return { data: result.student };
}

import {
  deleteAnnouncementById,
  deleteFacultyById,
  findAllAnnouncements,
  findAllFaculty,
  insertAnnouncement,
  insertFaculty,
  updateAnnouncementById,
  updateFacultyById,
} from './content.model.js';

export async function getAnnouncements() {
  const rows = await findAllAnnouncements();
  return rows.map((r) => ({
    announcementId: Number(r.announcement_id),
    title: r.title,
    body: r.body,
    postedByName: r.posted_by_name,
    createdAt: r.created_at,
  }));
}

export async function createNewAnnouncement(title: string, body: string, postedBy: number) {
  return insertAnnouncement(title, body, postedBy);
}

export async function editAnnouncement(announcementId: number, title: string, body: string) {
  return updateAnnouncementById(announcementId, title, body);
}

export async function removeAnnouncement(announcementId: number) {
  return deleteAnnouncementById(announcementId);
}

export async function getFaculty() {
  const rows = await findAllFaculty();
  return rows.map((r) => ({
    facultyId: Number(r.faculty_id),
    fullName: r.full_name,
    titlePosition: r.title_position,
    bio: r.bio,
  }));
}

export async function createNewFaculty(
  fullName: string,
  titlePosition: string,
  bio: string,
  managedBy: number
) {
  return insertFaculty(fullName, titlePosition, bio, managedBy);
}

export async function editFaculty(
  facultyId: number,
  fullName: string,
  titlePosition: string,
  bio: string
) {
  return updateFacultyById(facultyId, fullName, titlePosition, bio);
}

export async function removeFaculty(facultyId: number) {
  return deleteFacultyById(facultyId);
}

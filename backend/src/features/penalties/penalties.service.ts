import {
  findActiveTermPenalties,
  findPenaltyLevels,
  insertPenalty,
  resolvePenaltyById,
} from './penalties.model.js';

export async function getPenalties() {
  const rows = await findActiveTermPenalties();
  return rows.map((r) => ({
    penaltyId: Number(r.penalty_id),
    userId: Number(r.user_id),
    studentFirstName: r.student_first_name,
    studentLastName: r.student_last_name,
    studentIdNumber: r.student_id_number,
    studentYearLevel: r.student_year_level,
    studentSection: r.student_section,
    levelId: Number(r.level_id),
    levelName: r.level_name,
    levelDescription: r.level_description,
    reason: r.reason,
    dateIssued: r.date_issued,
    status: r.status,
    issuedByName: r.issued_by_name,
    resolvedByName: r.resolved_by_name,
  }));
}

export async function getPenaltyLevels() {
  const rows = await findPenaltyLevels();
  return rows.map((r) => ({
    levelId: Number(r.level_id),
    levelName: r.level_name,
    description: r.description,
    requirements: r.requirements,
  }));
}

export async function issuePenalty(
  userId: number,
  levelId: number,
  reason: string,
  issuedBy: number
): Promise<number | null> {
  return insertPenalty(userId, levelId, reason, issuedBy);
}

export async function resolvePenalty(penaltyId: number, resolvedBy: number): Promise<boolean> {
  return resolvePenaltyById(penaltyId, resolvedBy);
}

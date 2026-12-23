import bcrypt from 'bcrypt';
import { parse } from 'csv-parse/sync';
import crypto from 'node:crypto';
import {
  findAllMembers,
  findExistingIdentifiers,
  insertMember,
  insertMembersBulk,
  MemberRow,
  NewMemberRecord,
  setOfficerPositionForActiveTerm,
  updateMemberById,
  updateMemberStatusById,
} from './members.model.js';

export interface MemberResponse {
  userId: number;
  email: string;
  idNumber: string;
  firstName: string;
  lastName: string;
  yearLevel: number | null;
  section: string | null;
  isActive: boolean;
  position: string | null;
}

export interface ImportErrorItem {
  row: number;
  idNumber: string;
  message: string;
}

const idNumberRegex = /^\d{4}-\d{4}-[A-Z]$/;

function mapMember(row: MemberRow): MemberResponse {
  return {
    userId: Number(row.user_id),
    email: row.email,
    idNumber: row.id_number,
    firstName: row.first_name,
    lastName: row.last_name,
    yearLevel: row.year_level,
    section: row.section,
    isActive: row.is_active,
    position: row.position,
  };
}

function buildSchoolEmail(firstName: string, lastName: string): string {
  const first = firstName.toLowerCase().replace(/\s+/g, '');
  const last = lastName.toLowerCase().replace(/\s+/g, '');
  return `${first}.${last}@students.isatu.edu.ph`;
}

export async function getAllMembers(): Promise<MemberResponse[]> {
  const rows = await findAllMembers();
  return rows.map(mapMember);
}

export async function addMember(input: {
  firstName: string;
  lastName: string;
  idNumber: string;
  yearLevel: number;
  section: string;
}): Promise<{ member?: MemberResponse; error?: string }> {
  const firstName = input.firstName.trim().toUpperCase();
  const lastName = input.lastName.trim().toUpperCase();
  const idNumber = input.idNumber.trim().toUpperCase();
  const section = input.section.trim().toUpperCase();
  const email = buildSchoolEmail(firstName, lastName);

  const existing = await findExistingIdentifiers([idNumber], [email]);
  if (existing.idNumbers.has(idNumber)) {
    return { error: 'ID number already exists' };
  }
  if (existing.emails.has(email)) {
    return { error: 'Generated email already exists' };
  }

  const passwordHash = await bcrypt.hash(lastName, 10);
  const qrToken = crypto.randomUUID();

  const row = await insertMember({
    email,
    passwordHash,
    idNumber,
    firstName,
    lastName,
    yearLevel: input.yearLevel,
    section,
    qrToken,
  });

  return { member: mapMember(row) };
}

export async function editMember(
  userId: number,
  input: {
    firstName: string;
    lastName: string;
    idNumber: string;
    yearLevel: number;
    section: string;
  }
): Promise<{ member?: MemberResponse; error?: string; notFound?: boolean }> {
  const firstName = input.firstName.trim().toUpperCase();
  const lastName = input.lastName.trim().toUpperCase();
  const idNumber = input.idNumber.trim().toUpperCase();
  const section = input.section.trim().toUpperCase();
  const email = buildSchoolEmail(firstName, lastName);

  const existing = await findExistingIdentifiers([idNumber], [email], userId);
  if (existing.idNumbers.has(idNumber)) {
    return { error: 'ID number already exists' };
  }
  if (existing.emails.has(email)) {
    return { error: 'Generated email already exists' };
  }

  const row = await updateMemberById(
    userId,
    firstName,
    lastName,
    idNumber,
    email,
    input.yearLevel,
    section
  );
  if (!row) {
    return { notFound: true };
  }

  return { member: mapMember(row) };
}

export async function changeMemberStatus(
  userId: number,
  isActive: boolean
): Promise<MemberResponse | null> {
  const row = await updateMemberStatusById(userId, isActive);
  return row ? mapMember(row) : null;
}

export async function assignMemberPosition(
  userId: number,
  position: string
): Promise<'ok' | 'no_active_term' | 'user_not_found'> {
  return setOfficerPositionForActiveTerm(userId, position.trim());
}

export async function importMembersFromCsv(buffer: Buffer): Promise<{
  importedCount?: number;
  totalRows: number;
  errors?: ImportErrorItem[];
}> {
  const rawRecords = parse(buffer, {
    columns: (headers: string[]) => headers.map((h) => h.trim().toLowerCase()),
    skip_empty_lines: true,
    trim: true,
  }) as Record<string, string>[];

  const totalRows = rawRecords.length;
  const errors: ImportErrorItem[] = [];
  const prepared: {
    rowNumber: number;
    firstName: string;
    lastName: string;
    idNumber: string;
    email: string;
    yearLevel: number;
    section: string;
  }[] = [];

  const seenIds = new Set<string>();
  const seenEmails = new Set<string>();

  rawRecords.forEach((raw, index) => {
    const rowNumber = index + 2;
    const firstName = (raw.first_name ?? '').trim().toUpperCase();
    const lastName = (raw.last_name ?? '').trim().toUpperCase();
    const idNumber = (raw.id_number ?? '').trim().toUpperCase();
    const section = (raw.section ?? '').trim().toUpperCase();
    const yearLevel = Number.parseInt((raw.year_level ?? '').trim(), 10);

    if (!firstName || !lastName) {
      errors.push({ row: rowNumber, idNumber: idNumber || '-', message: 'Missing name' });
      return;
    }

    if (!idNumberRegex.test(idNumber)) {
      errors.push({
        row: rowNumber,
        idNumber: idNumber || '-',
        message: 'Invalid ID number format',
      });
      return;
    }

    if (Number.isNaN(yearLevel) || yearLevel < 1 || yearLevel > 4) {
      errors.push({ row: rowNumber, idNumber, message: 'Year level must be 1 to 4' });
      return;
    }

    if (!section) {
      errors.push({ row: rowNumber, idNumber, message: 'Missing section' });
      return;
    }

    const email = buildSchoolEmail(firstName, lastName);

    if (seenIds.has(idNumber)) {
      errors.push({ row: rowNumber, idNumber, message: 'Duplicate ID number in file' });
      return;
    }
    if (seenEmails.has(email)) {
      errors.push({ row: rowNumber, idNumber, message: 'Duplicate generated email in file' });
      return;
    }

    seenIds.add(idNumber);
    seenEmails.add(email);

    prepared.push({ rowNumber, firstName, lastName, idNumber, email, yearLevel, section });
  });

  if (prepared.length > 0) {
    const existing = await findExistingIdentifiers(
      prepared.map((p) => p.idNumber),
      prepared.map((p) => p.email)
    );

    for (const item of prepared) {
      if (existing.idNumbers.has(item.idNumber)) {
        errors.push({
          row: item.rowNumber,
          idNumber: item.idNumber,
          message: 'ID number already exists',
        });
      } else if (existing.emails.has(item.email)) {
        errors.push({
          row: item.rowNumber,
          idNumber: item.idNumber,
          message: 'Generated email already exists',
        });
      }
    }
  }

  if (errors.length > 0) {
    errors.sort((a, b) => a.row - b.row);
    return { totalRows, errors };
  }

  const recordsToInsert: NewMemberRecord[] = await Promise.all(
    prepared.map(async (item) => ({
      email: item.email,
      passwordHash: await bcrypt.hash(item.lastName, 10),
      idNumber: item.idNumber,
      firstName: item.firstName,
      lastName: item.lastName,
      yearLevel: item.yearLevel,
      section: item.section,
      qrToken: crypto.randomUUID(),
    }))
  );

  const importedCount = await insertMembersBulk(recordsToInsert);
  return { importedCount, totalRows };
}

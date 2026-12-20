import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env.js';
import { findUserById, findUserByIdNumber, hasActiveOfficerPosition } from './auth.model.js';

export interface AuthUserResponse {
  userId: number;
  email: string;
  firstName: string;
  lastName: string;
  isOfficer: boolean;
}

function signToken(userId: number, officerVerified: boolean): string {
  return jwt.sign({ userId, officerVerified }, env.JWT_SECRET, { expiresIn: '8h' });
}

export async function loginUser(
  idNumber: string,
  password: string
): Promise<{ token: string; user: AuthUserResponse } | null> {
  const row = await findUserByIdNumber(idNumber);
  if (!row || !row.is_active) {
    return null;
  }

  const valid = await bcrypt.compare(password, row.password_hash);
  if (!valid) {
    return null;
  }

  const isOfficer = await hasActiveOfficerPosition(row.user_id);
  const token = signToken(row.user_id, false);

  return {
    token,
    user: {
      userId: row.user_id,
      email: row.email,
      firstName: row.first_name,
      lastName: row.last_name,
      isOfficer,
    },
  };
}

export async function verifyOfficerPassword(
  userId: number,
  password: string
): Promise<{ token: string } | null> {
  const row = await findUserById(userId);
  if (!row || !row.is_active) {
    return null;
  }

  const valid = await bcrypt.compare(password, row.password_hash);
  if (!valid) {
    return null;
  }

  const isOfficer = await hasActiveOfficerPosition(row.user_id);
  if (!isOfficer) {
    return null;
  }

  return { token: signToken(row.user_id, true) };
}

export async function getCurrentUser(userId: number): Promise<AuthUserResponse | null> {
  const row = await findUserById(userId);
  if (!row || !row.is_active) {
    return null;
  }

  const isOfficer = await hasActiveOfficerPosition(row.user_id);
  return {
    userId: row.user_id,
    email: row.email,
    firstName: row.first_name,
    lastName: row.last_name,
    isOfficer,
  };
}

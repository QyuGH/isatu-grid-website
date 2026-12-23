import { z } from 'zod';

const idNumberRegex = /^\d{4}-\d{4}-[A-Za-z]$/;

export const createMemberSchema = z.object({
  firstName: z.string().trim().min(1, 'First name is required'),
  lastName: z.string().trim().min(1, 'Last name is required'),
  idNumber: z.string().trim().regex(idNumberRegex, 'ID number must match YYYY-XXXX-L'),
  yearLevel: z.coerce.number().int().min(1).max(4),
  section: z.string().trim().min(1, 'Section is required'),
});

export const updateMemberSchema = z.object({
  firstName: z.string().trim().min(1, 'First name is required'),
  lastName: z.string().trim().min(1, 'Last name is required'),
  idNumber: z.string().trim().regex(idNumberRegex, 'ID number must match YYYY-XXXX-L'),
  yearLevel: z.coerce.number().int().min(1).max(4),
  section: z.string().trim().min(1, 'Section is required'),
});

export const updateStatusSchema = z.object({
  isActive: z.boolean(),
});

export const assignPositionSchema = z.object({
  position: z.string().trim(),
});

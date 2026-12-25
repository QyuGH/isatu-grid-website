import { z } from 'zod';

export const announcementBodySchema = z.object({
  title: z.string().trim().min(1, 'Title is required'),
  body: z.string().trim().min(1, 'Body is required'),
});

export const facultyPositions = [
  'IT Department Head',
  'GRID Adviser',
  'GRID Assistant Adviser',
  'IT Faculty',
] as const;

export const facultyBodySchema = z.object({
  fullName: z.string().trim().min(1, 'Full name is required'),
  titlePosition: z.enum(facultyPositions),
  bio: z.string().trim().optional().default(''),
});

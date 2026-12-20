import { z } from 'zod';

export const loginSchema = z.object({
  idNumber: z.string().min(1),
  password: z.string().min(1),
});

export const verifyOfficerSchema = z.object({
  password: z.string().min(1),
});

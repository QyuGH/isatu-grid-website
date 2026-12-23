import { z } from 'zod';

export const feeBodySchema = z.object({
  name: z.string().trim().min(1, 'Fee name is required'),
  amount: z.coerce.number().positive('Amount must be greater than 0'),
  isMandatory: z.boolean(),
});

export const createPaymentSchema = z.object({
  userId: z.coerce.number().int().positive(),
  amount: z.coerce.number().positive('Amount must be greater than 0'),
  datePaid: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date'),
});

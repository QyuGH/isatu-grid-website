import { z } from 'zod';

export const issuePenaltySchema = z.object({
  userId: z.coerce.number().int().positive(),
  levelId: z.coerce.number().int().positive(),
  reason: z.string().trim().min(1, 'Reason is required'),
});

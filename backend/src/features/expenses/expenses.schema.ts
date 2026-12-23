import { z } from 'zod';

export const expenseBodySchema = z.object({
  description: z.string().trim().min(1, 'Description is required'),
  amount: z.coerce.number().positive('Amount must be greater than 0'),
  category: z.string().trim().min(1, 'Category is required'),
  occasion: z.string().trim().optional().default(''),
  dateIncurred: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date'),
});

export const updateExpenseStatusSchema = z.object({
  status: z.enum(['approved', 'rejected']),
});

import { uploadReceiptImage } from '../../config/storage.js';
import {
  ExpenseRow,
  findActiveTermExpenses,
  insertExpense,
  updateExpenseById,
  updateExpenseStatusById,
} from './expenses.model.js';

export interface ExpenseResponse {
  expenseId: number;
  description: string;
  amount: number;
  category: string | null;
  occasion: string | null;
  dateIncurred: string;
  receiptImageUrl: string | null;
  status: 'pending' | 'approved' | 'rejected';
  enteredByName: string | null;
  approvedByName: string | null;
}

function mapExpense(row: ExpenseRow): ExpenseResponse {
  return {
    expenseId: Number(row.expense_id),
    description: row.description,
    amount: Number(row.amount),
    category: row.category,
    occasion: row.occasion,
    dateIncurred: row.date_incurred,
    receiptImageUrl: row.receipt_image_url,
    status: row.status,
    enteredByName: row.entered_by_name,
    approvedByName: row.approved_by_name,
  };
}

export async function getExpenses(): Promise<ExpenseResponse[]> {
  const rows = await findActiveTermExpenses();
  return rows.map(mapExpense);
}

export async function createNewExpense(
  input: {
    description: string;
    amount: number;
    category: string;
    occasion: string;
    dateIncurred: string;
  },
  enteredBy: number,
  fileBuffer?: Buffer
): Promise<ExpenseResponse | null> {
  const receiptImageUrl = fileBuffer ? await uploadReceiptImage(fileBuffer) : null;
  const row = await insertExpense({
    ...input,
    receiptImageUrl,
    enteredBy,
  });
  return row ? mapExpense(row) : null;
}

export async function editExpense(
  expenseId: number,
  input: {
    description: string;
    amount: number;
    category: string;
    occasion: string;
    dateIncurred: string;
  },
  fileBuffer?: Buffer
): Promise<boolean> {
  const receiptImageUrl = fileBuffer ? await uploadReceiptImage(fileBuffer) : undefined;
  return updateExpenseById(expenseId, { ...input, receiptImageUrl });
}

export async function changeExpenseStatus(
  expenseId: number,
  status: 'approved' | 'rejected',
  approvedBy: number
): Promise<boolean> {
  return updateExpenseStatusById(expenseId, status, approvedBy);
}

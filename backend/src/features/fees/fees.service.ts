import {
  FeeSummaryRow,
  findActiveTermFees,
  findFeeById,
  findFeeRoster,
  findStudentPaymentHistory,
  insertFee,
  insertPayment,
  updateFeeById,
} from './fees.model.js';

export interface FeeSummaryResponse {
  feeId: number;
  termId: number;
  termName: string;
  name: string;
  amount: number;
  isMandatory: boolean;
  totalActiveStudents: number;
  fullyPaidCount: number;
}

function mapFee(row: FeeSummaryRow): FeeSummaryResponse {
  return {
    feeId: Number(row.fee_id),
    termId: Number(row.term_id),
    termName: row.term_name,
    name: row.name,
    amount: Number(row.amount),
    isMandatory: row.is_mandatory,
    totalActiveStudents: Number(row.total_active_students),
    fullyPaidCount: Number(row.fully_paid_count),
  };
}

export async function getFees(): Promise<FeeSummaryResponse[]> {
  const rows = await findActiveTermFees();
  return rows.map(mapFee);
}

export async function createNewFee(
  name: string,
  amount: number,
  isMandatory: boolean,
  createdBy: number
): Promise<FeeSummaryResponse | null> {
  const feeId = await insertFee(name, amount, isMandatory, createdBy);
  if (!feeId) return null;
  const row = await findFeeById(feeId);
  return row ? mapFee(row) : null;
}

export async function editFee(
  feeId: number,
  name: string,
  amount: number,
  isMandatory: boolean
): Promise<boolean> {
  return updateFeeById(feeId, name, amount, isMandatory);
}

export async function getFeeRoster(feeId: number) {
  const feeRow = await findFeeById(feeId);
  if (!feeRow) return null;

  const fee = mapFee(feeRow);
  const rows = await findFeeRoster(feeId);

  const roster = rows.map((row) => {
    const paid = Number(row.paid_amount);
    const balance = Math.max(0, fee.amount - paid);
    const status = paid >= fee.amount ? 'paid' : paid > 0 ? 'partial' : 'unpaid';

    return {
      userId: Number(row.user_id),
      firstName: row.first_name,
      lastName: row.last_name,
      idNumber: row.id_number,
      yearLevel: row.year_level,
      section: row.section,
      paid,
      balance,
      status,
    };
  });

  return { fee, roster };
}

export async function getStudentPayments(feeId: number, userId: number) {
  const rows = await findStudentPaymentHistory(feeId, userId);
  return rows.map((r) => ({
    paymentId: Number(r.payment_id),
    amount: Number(r.amount),
    datePaid: r.date_paid,
    recordedByName: r.recorded_by_name,
  }));
}

export async function recordStudentPayment(
  feeId: number,
  userId: number,
  amount: number,
  datePaid: string,
  recordedBy: number
): Promise<{ paymentId?: number; error?: string }> {
  const feeRow = await findFeeById(feeId);
  if (!feeRow) {
    return { error: 'Fee not found' };
  }

  const history = await findStudentPaymentHistory(feeId, userId);
  const alreadyPaid = history.reduce((sum, item) => sum + Number(item.amount), 0);
  const remaining = Math.max(0, Number(feeRow.amount) - alreadyPaid);

  if (remaining <= 0) {
    return { error: 'Student has already paid this fee in full' };
  }
  if (amount > remaining) {
    return { error: `Amount exceeds remaining balance of ${remaining.toFixed(2)}` };
  }

  const paymentId = await insertPayment(feeId, userId, amount, datePaid, recordedBy);
  return { paymentId };
}

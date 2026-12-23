import {
  ArrowLeft,
  ArrowRight,
  ClockCounterClockwise,
  CreditCard,
  MagnifyingGlass,
  PencilSimple,
  Plus,
  X,
} from '@phosphor-icons/react';
import { type FormEvent, useEffect, useState } from 'react';
import { OfficerPageShell } from '../../components/officer/OfficerPageShell';
import { DatePicker } from '../../components/ui/DatePicker';
import { Select } from '../../components/ui/Select';
import { apiClient } from '../../lib/apiClient';

interface FeeItem {
  feeId: number;
  termId: number;
  termName: string;
  name: string;
  amount: number;
  isMandatory: boolean;
  totalActiveStudents: number;
  fullyPaidCount: number;
}

interface RosterStudent {
  userId: number;
  firstName: string;
  lastName: string;
  idNumber: string;
  yearLevel: number | null;
  section: string | null;
  paid: number;
  balance: number;
  status: 'paid' | 'partial' | 'unpaid';
}

interface PaymentHistoryItem {
  paymentId: number;
  amount: number;
  datePaid: string;
  recordedByName: string | null;
}

const feeTypeOptions = [
  { value: 'all', label: 'All fee types' },
  { value: 'mandatory', label: 'Mandatory' },
  { value: 'optional', label: 'Optional' },
];

const rosterStatusOptions = [
  { value: 'all', label: 'All statuses' },
  { value: 'paid', label: 'Paid' },
  { value: 'partial', label: 'Partial' },
  { value: 'unpaid', label: 'Unpaid' },
];

const yearOptions = [
  { value: 'all', label: 'All year levels' },
  { value: '1', label: 'First year' },
  { value: '2', label: 'Second year' },
  { value: '3', label: 'Third year' },
  { value: '4', label: 'Fourth year' },
];

function formatMoney(amount: number): string {
  return `₱${amount.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function formatDate(iso: string): string {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function formatYearSection(yearLevel: number | null, section: string | null): string {
  if (!yearLevel && !section) return '—';
  return `${yearLevel ?? ''}${section ?? ''}`;
}

export function FeesAndPaymentsPage() {
  const [fees, setFees] = useState<FeeItem[]>([]);
  const [activeTermName, setActiveTermName] = useState('the active term');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [feeSearch, setFeeSearch] = useState('');
  const [feeTypeFilter, setFeeTypeFilter] = useState('all');

  const [feeDrawerMode, setFeeDrawerMode] = useState<'add' | 'edit' | null>(null);
  const [editingFee, setEditingFee] = useState<FeeItem | null>(null);
  const [feeName, setFeeName] = useState('');
  const [feeAmount, setFeeAmount] = useState('');
  const [feeMandatory, setFeeMandatory] = useState(true);
  const [feeFormError, setFeeFormError] = useState<string | null>(null);
  const [feeSubmitting, setFeeSubmitting] = useState(false);

  const [selectedFee, setSelectedFee] = useState<FeeItem | null>(null);
  const [roster, setRoster] = useState<RosterStudent[]>([]);
  const [rosterLoading, setRosterLoading] = useState(false);
  const [rosterSearch, setRosterSearch] = useState('');
  const [rosterYearFilter, setRosterYearFilter] = useState('all');
  const [rosterSectionFilter, setRosterSectionFilter] = useState('all');
  const [rosterStatusFilter, setRosterStatusFilter] = useState('all');

  const [paymentStudent, setPaymentStudent] = useState<RosterStudent | null>(null);
  const [paymentHistory, setPaymentHistory] = useState<PaymentHistoryItem[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentDate, setPaymentDate] = useState('');
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [paymentSubmitting, setPaymentSubmitting] = useState(false);

  async function loadFees() {
    setLoading(true);
    try {
      const [feesRes, termsRes] = await Promise.all([
        apiClient.get<{ success: boolean; data: FeeItem[] }>('/officer/fees'),
        apiClient.get<{ success: boolean; data: { name: string; isActive: boolean }[] }>(
          '/officer/terms'
        ),
      ]);
      setFees(feesRes.data.data);
      const active = termsRes.data.data.find((t) => t.isActive);
      if (active) {
        setActiveTermName(active.name);
      }
      setError(null);
    } catch {
      setError('Unable to load fees.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadFees();
  }, []);

  async function openRoster(fee: FeeItem) {
    setSelectedFee(fee);
    setRosterLoading(true);
    setRosterSearch('');
    setRosterYearFilter('all');
    setRosterSectionFilter('all');
    setRosterStatusFilter('all');
    try {
      const res = await apiClient.get<{
        success: boolean;
        data: { fee: FeeItem; roster: RosterStudent[] };
      }>(`/officer/fees/${fee.feeId}/roster`);
      setSelectedFee(res.data.data.fee);
      setRoster(res.data.data.roster);
    } catch {
      setError('Unable to load student roster.');
    } finally {
      setRosterLoading(false);
    }
  }

  function openAddFeeDrawer() {
    setEditingFee(null);
    setFeeName('');
    setFeeAmount('');
    setFeeMandatory(true);
    setFeeFormError(null);
    setFeeDrawerMode('add');
  }

  function openEditFeeDrawer(fee: FeeItem) {
    setEditingFee(fee);
    setFeeName(fee.name);
    setFeeAmount(String(fee.amount));
    setFeeMandatory(fee.isMandatory);
    setFeeFormError(null);
    setFeeDrawerMode('edit');
  }

  async function handleSaveFee(e: FormEvent) {
    e.preventDefault();
    setFeeFormError(null);
    setFeeSubmitting(true);

    try {
      const payload = {
        name: feeName,
        amount: Number(feeAmount),
        isMandatory: feeMandatory,
      };
      if (feeDrawerMode === 'add') {
        await apiClient.post('/officer/fees', payload);
      } else if (feeDrawerMode === 'edit' && editingFee) {
        await apiClient.patch(`/officer/fees/${editingFee.feeId}`, payload);
      }
      setFeeDrawerMode(null);
      await loadFees();
    } catch {
      setFeeFormError('Unable to save fee.');
    } finally {
      setFeeSubmitting(false);
    }
  }

  async function openPaymentDrawer(student: RosterStudent) {
    if (!selectedFee) return;
    setPaymentStudent(student);
    setPaymentAmount(student.balance > 0 ? String(student.balance) : '');
    setPaymentDate(new Date().toISOString().slice(0, 10));
    setPaymentError(null);
    setHistoryLoading(true);
    try {
      const res = await apiClient.get<{ success: boolean; data: PaymentHistoryItem[] }>(
        `/officer/fees/${selectedFee.feeId}/payments/${student.userId}`
      );
      setPaymentHistory(res.data.data);
    } catch {
      setPaymentHistory([]);
    } finally {
      setHistoryLoading(false);
    }
  }

  async function handleRecordPayment(e: FormEvent) {
    e.preventDefault();
    if (!selectedFee || !paymentStudent) return;
    setPaymentError(null);

    if (!paymentDate) {
      setPaymentError('Please select a payment date.');
      return;
    }

    setPaymentSubmitting(true);
    try {
      await apiClient.post(`/officer/fees/${selectedFee.feeId}/payments`, {
        userId: paymentStudent.userId,
        amount: Number(paymentAmount),
        datePaid: paymentDate,
      });
      setPaymentStudent(null);
      await openRoster(selectedFee);
      await loadFees();
    } catch {
      setPaymentError(
        'Unable to record payment. Check that the amount does not exceed the balance.'
      );
    } finally {
      setPaymentSubmitting(false);
    }
  }

  const filteredFees = fees.filter((fee) => {
    const matchesSearch = fee.name.toLowerCase().includes(feeSearch.toLowerCase());
    const matchesType =
      feeTypeFilter === 'all' ||
      (feeTypeFilter === 'mandatory' && fee.isMandatory) ||
      (feeTypeFilter === 'optional' && !fee.isMandatory);
    return matchesSearch && matchesType;
  });

  const uniqueSections = Array.from(
    new Set(roster.map((s) => s.section).filter((s): s is string => Boolean(s)))
  ).sort();

  const sectionOptions = [
    { value: 'all', label: 'All sections' },
    ...uniqueSections.map((s) => ({ value: s, label: s })),
  ];

  const filteredRoster = roster.filter((student) => {
    const q = rosterSearch.toLowerCase();
    const matchesSearch =
      student.firstName.toLowerCase().includes(q) ||
      student.lastName.toLowerCase().includes(q) ||
      student.idNumber.toLowerCase().includes(q);
    const matchesYear =
      rosterYearFilter === 'all' || String(student.yearLevel) === rosterYearFilter;
    const matchesSection = rosterSectionFilter === 'all' || student.section === rosterSectionFilter;
    const matchesStatus = rosterStatusFilter === 'all' || student.status === rosterStatusFilter;
    return matchesSearch && matchesYear && matchesSection && matchesStatus;
  });

  return (
    <OfficerPageShell
      title="Fees and Payments"
      description="Manage term dues and track payments across the student roster."
    >
      {error && <p className="body-sm text-neutral-700 mb-4">{error}</p>}

      {!selectedFee ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <div className="flex flex-wrap items-center gap-3 flex-1">
              <div className="relative flex-1 min-w-[220px] max-w-md">
                <MagnifyingGlass
                  size={16}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400"
                />
                <input
                  type="text"
                  placeholder="Search fees..."
                  value={feeSearch}
                  onChange={(e) => setFeeSearch(e.target.value)}
                  className="w-full border border-neutral-300 bg-white pl-9 pr-3 py-2 body-sm text-black rounded-none focus:outline-none focus:border-black"
                />
              </div>

              <Select value={feeTypeFilter} onChange={setFeeTypeFilter} options={feeTypeOptions} />
            </div>

            <button
              type="button"
              onClick={openAddFeeDrawer}
              className="bg-black text-white px-4 py-2 label font-semibold rounded-none flex items-center gap-2 motion-fast hover:bg-neutral-800"
            >
              <Plus size={16} weight="bold" />
              ADD FEE
            </button>
          </div>

          {loading ? (
            <p className="body-sm text-neutral-500">Loading...</p>
          ) : filteredFees.length === 0 ? (
            <div className="border border-neutral-200 p-8 text-center">
              <p className="body-sm text-neutral-500">No fees found for the active term.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredFees.map((fee) => (
                <div
                  key={fee.feeId}
                  className="border border-neutral-200 bg-white p-5 rounded-none flex flex-col justify-between hover:border-black motion-fast"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-4">
                      {fee.isMandatory ? (
                        <span className="inline-block bg-black text-white px-2.5 py-1 caption font-semibold rounded-none">
                          MANDATORY
                        </span>
                      ) : (
                        <span className="inline-block border border-dashed border-neutral-400 text-neutral-600 px-2.5 py-1 caption rounded-none">
                          OPTIONAL
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={() => openEditFeeDrawer(fee)}
                        className="border border-neutral-300 px-2.5 py-1 label text-black rounded-none inline-flex items-center gap-1 motion-fast hover:border-black hover:bg-neutral-100"
                      >
                        <PencilSimple size={14} />
                        Edit
                      </button>
                    </div>

                    <h3 className="heading-4 text-black">{fee.name}</h3>
                    <p className="body-base font-semibold text-black mt-1">
                      {formatMoney(fee.amount)}
                    </p>
                    <p className="body-sm text-neutral-500 mt-1">
                      {fee.fullyPaidCount} of {fee.totalActiveStudents} fully paid
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => openRoster(fee)}
                    className="mt-5 pt-3 border-t border-neutral-200 flex items-center justify-between w-full label font-semibold text-black hover:text-neutral-600 motion-fast"
                  >
                    <span>View roster</span>
                    <ArrowRight size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </>
      ) : (
        <>
          <button
            type="button"
            onClick={() => setSelectedFee(null)}
            className="border border-neutral-300 px-3 py-2 label text-black rounded-none inline-flex items-center gap-2 motion-fast hover:border-black mb-5"
          >
            <ArrowLeft size={14} />
            All fees
          </button>

          <div className="border border-neutral-200 p-5 mb-6 flex items-center justify-between gap-4">
            <div>
              <h2 className="heading-4 text-black">{selectedFee.name}</h2>
              <p className="body-sm text-neutral-600 mt-1">
                {formatMoney(selectedFee.amount)} · {selectedFee.fullyPaidCount} of{' '}
                {selectedFee.totalActiveStudents} fully paid
              </p>
            </div>
            {selectedFee.isMandatory ? (
              <span className="inline-block bg-black text-white px-2.5 py-1 caption font-semibold rounded-none">
                MANDATORY
              </span>
            ) : (
              <span className="inline-block border border-dashed border-neutral-400 text-neutral-600 px-2.5 py-1 caption rounded-none">
                OPTIONAL
              </span>
            )}
          </div>

          <h3 className="heading-4 text-black mb-4">Student roster</h3>

          <div className="flex flex-wrap items-center gap-3 mb-6">
            <div className="relative flex-1 min-w-[220px] max-w-md">
              <MagnifyingGlass
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400"
              />
              <input
                type="text"
                placeholder="Search name or ID..."
                value={rosterSearch}
                onChange={(e) => setRosterSearch(e.target.value)}
                className="w-full border border-neutral-300 bg-white pl-9 pr-3 py-2 body-sm text-black rounded-none focus:outline-none focus:border-black"
              />
            </div>

            <Select value={rosterYearFilter} onChange={setRosterYearFilter} options={yearOptions} />
            <Select
              value={rosterSectionFilter}
              onChange={setRosterSectionFilter}
              options={sectionOptions}
            />
            <Select
              value={rosterStatusFilter}
              onChange={setRosterStatusFilter}
              options={rosterStatusOptions}
            />
          </div>

          <div className="border border-neutral-200 overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-neutral-100 border-b border-neutral-200">
                  <th className="px-4 py-3 caption tracking-wider text-neutral-600 font-semibold">
                    STUDENT
                  </th>
                  <th className="px-4 py-3 caption tracking-wider text-neutral-600 font-semibold">
                    ID NUMBER
                  </th>
                  <th className="px-4 py-3 caption tracking-wider text-neutral-600 font-semibold">
                    YEAR & SECTION
                  </th>
                  <th className="px-4 py-3 caption tracking-wider text-neutral-600 font-semibold">
                    PAID
                  </th>
                  <th className="px-4 py-3 caption tracking-wider text-neutral-600 font-semibold">
                    BALANCE
                  </th>
                  <th className="px-4 py-3 caption tracking-wider text-neutral-600 font-semibold">
                    STATUS
                  </th>
                  <th className="px-4 py-3 caption tracking-wider text-neutral-600 font-semibold">
                    ACTIONS
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200">
                {rosterLoading ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-6 body-sm text-neutral-500 text-center">
                      Loading...
                    </td>
                  </tr>
                ) : filteredRoster.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-6 body-sm text-neutral-500 text-center">
                      No students found.
                    </td>
                  </tr>
                ) : (
                  filteredRoster.map((student) => (
                    <tr key={student.userId} className="hover:bg-neutral-50 motion-fast">
                      <td className="px-4 py-3.5 body-sm font-medium text-black">
                        {student.firstName} {student.lastName}
                      </td>
                      <td className="px-4 py-3.5 body-sm text-neutral-700">{student.idNumber}</td>
                      <td className="px-4 py-3.5 body-sm text-neutral-700">
                        {formatYearSection(student.yearLevel, student.section)}
                      </td>
                      <td className="px-4 py-3.5 body-sm text-black">
                        {formatMoney(student.paid)}
                      </td>
                      <td className="px-4 py-3.5 body-sm text-black">
                        {formatMoney(student.balance)}
                      </td>
                      <td className="px-4 py-3.5">
                        {student.status === 'paid' ? (
                          <span className="inline-block bg-black text-white px-2.5 py-1 caption font-semibold rounded-none">
                            PAID
                          </span>
                        ) : student.status === 'partial' ? (
                          <span className="inline-block border border-neutral-400 text-black px-2.5 py-1 caption font-semibold rounded-none">
                            PARTIAL
                          </span>
                        ) : (
                          <span className="inline-block border border-dashed border-neutral-300 text-neutral-500 px-2.5 py-1 caption rounded-none">
                            UNPAID
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <button
                          type="button"
                          onClick={() => openPaymentDrawer(student)}
                          className="border border-neutral-300 px-3 py-1.5 label text-black rounded-none inline-flex items-center gap-1.5 motion-fast hover:border-black hover:bg-neutral-100"
                        >
                          {student.status === 'paid' ? (
                            <>
                              <ClockCounterClockwise size={14} />
                              Payment history
                            </>
                          ) : (
                            <>
                              <CreditCard size={14} />
                              Record payment
                            </>
                          )}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      {feeDrawerMode && (
        <div className="fixed inset-0 z-40 flex justify-end bg-black/40">
          <div className="w-full max-w-md bg-white h-full border-l border-neutral-200 p-6 overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-neutral-200">
              <h3 className="heading-4 text-black">
                {feeDrawerMode === 'add' ? 'Add fee' : 'Edit fee'}
              </h3>
              <button
                type="button"
                onClick={() => setFeeDrawerMode(null)}
                className="p-2 border border-neutral-300 text-black rounded-none hover:border-black motion-fast"
              >
                <X size={16} />
              </button>
            </div>

            <p className="body-sm text-neutral-600 mt-4">Applies to {activeTermName}.</p>

            <form onSubmit={handleSaveFee} className="mt-5 space-y-5">
              <div>
                <label htmlFor="fee-name" className="label text-black block mb-1.5">
                  Fee name
                </label>
                <input
                  id="fee-name"
                  type="text"
                  required
                  value={feeName}
                  onChange={(e) => setFeeName(e.target.value)}
                  className="w-full border border-neutral-300 bg-white px-3 py-2 body-sm text-black rounded-none focus:outline-none focus:border-black"
                />
              </div>

              <div>
                <label htmlFor="fee-amount" className="label text-black block mb-1.5">
                  Amount (₱)
                </label>
                <input
                  id="fee-amount"
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={feeAmount}
                  onChange={(e) => setFeeAmount(e.target.value)}
                  className="w-full border border-neutral-300 bg-white px-3 py-2 body-sm text-black rounded-none focus:outline-none focus:border-black"
                />
              </div>

              <label className="flex items-center gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={feeMandatory}
                  onChange={(e) => setFeeMandatory(e.target.checked)}
                  className="h-4 w-4 accent-black rounded-none"
                />
                <span className="body-sm text-black">Mandatory</span>
              </label>

              {feeFormError && <p className="body-sm text-neutral-700">{feeFormError}</p>}

              <button
                type="submit"
                disabled={feeSubmitting}
                className="bg-black text-white px-4 py-2.5 label font-semibold rounded-none inline-flex items-center gap-2 motion-fast hover:bg-neutral-800 disabled:opacity-50"
              >
                <Plus size={16} weight="bold" />
                {feeSubmitting ? 'SAVING...' : feeDrawerMode === 'add' ? 'ADD FEE' : 'SAVE CHANGES'}
              </button>
            </form>
          </div>
        </div>
      )}

      {paymentStudent && selectedFee && (
        <div className="fixed inset-0 z-40 flex justify-end bg-black/40">
          <div className="w-full max-w-md bg-white h-full border-l border-neutral-200 p-6 overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-neutral-200">
              <h3 className="heading-4 text-black">
                {paymentStudent.status === 'paid' ? 'Payment history' : 'Record payment'}
              </h3>
              <button
                type="button"
                onClick={() => setPaymentStudent(null)}
                className="p-2 border border-neutral-300 text-black rounded-none hover:border-black motion-fast"
              >
                <X size={16} />
              </button>
            </div>

            <p className="body-sm text-neutral-600 mt-4">
              {paymentStudent.firstName} {paymentStudent.lastName} · {paymentStudent.idNumber} ·{' '}
              {selectedFee.name}
            </p>

            <div className="mt-4 border border-neutral-200 divide-y divide-neutral-200">
              <div className="flex justify-between px-4 py-3 body-sm">
                <span className="text-neutral-500">Balance</span>
                <span className="font-semibold text-black">
                  {formatMoney(paymentStudent.balance)}
                </span>
              </div>
              <div className="flex justify-between px-4 py-3 body-sm">
                <span className="text-neutral-500">Paid to date</span>
                <span className="font-semibold text-black">{formatMoney(paymentStudent.paid)}</span>
              </div>
            </div>

            <div className="mt-6">
              <h4 className="label text-black mb-2">Payment history</h4>
              {historyLoading ? (
                <p className="body-sm text-neutral-500">Loading...</p>
              ) : paymentHistory.length === 0 ? (
                <div className="border border-neutral-200 p-4 text-center">
                  <p className="body-sm text-neutral-500">No payments recorded yet.</p>
                </div>
              ) : (
                <div className="border border-neutral-200 divide-y divide-neutral-200">
                  {paymentHistory.map((item) => (
                    <div key={item.paymentId} className="px-4 py-3 flex justify-between body-sm">
                      <div>
                        <p className="text-black font-medium">{formatDate(item.datePaid)}</p>
                        <p className="caption text-neutral-500">
                          Recorded by {item.recordedByName ?? 'Officer'}
                        </p>
                      </div>
                      <span className="font-semibold text-black">{formatMoney(item.amount)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {paymentStudent.status !== 'paid' && (
              <form
                onSubmit={handleRecordPayment}
                className="mt-6 pt-6 border-t border-neutral-200 space-y-4"
              >
                <div>
                  <label htmlFor="pay-amount" className="label text-black block mb-1.5">
                    Amount (₱)
                  </label>
                  <input
                    id="pay-amount"
                    type="number"
                    step="0.01"
                    min="0.01"
                    max={paymentStudent.balance}
                    required
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(e.target.value)}
                    className="w-full border border-neutral-300 bg-white px-3 py-2 body-sm text-black rounded-none focus:outline-none focus:border-black"
                  />
                </div>

                <div>
                  <label className="label text-black block mb-1.5">Date paid</label>
                  <DatePicker value={paymentDate} onChange={setPaymentDate} />
                </div>

                {paymentError && <p className="body-sm text-neutral-700">{paymentError}</p>}

                <button
                  type="submit"
                  disabled={paymentSubmitting}
                  className="bg-black text-white px-4 py-2.5 label font-semibold rounded-none inline-flex items-center gap-2 motion-fast hover:bg-neutral-800 disabled:opacity-50"
                >
                  <CreditCard size={16} weight="bold" />
                  {paymentSubmitting ? 'RECORDING...' : 'RECORD PAYMENT'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </OfficerPageShell>
  );
}

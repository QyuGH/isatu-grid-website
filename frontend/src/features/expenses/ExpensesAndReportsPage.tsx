import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  Eye,
  FileText,
  MagnifyingGlass,
  PencilSimple,
  Plus,
  Receipt,
  UploadSimple,
  X,
} from '@phosphor-icons/react';
import { type FormEvent, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { OfficerPageShell } from '../../components/officer/OfficerPageShell';
import { ConfirmModal } from '../../components/ui/ConfirmModal';
import { DatePicker } from '../../components/ui/DatePicker';
import { Select } from '../../components/ui/Select';
import { apiClient } from '../../lib/apiClient';

interface ExpenseItem {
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

interface ReportSummaryItem {
  reportId: number;
  termId: number;
  termName: string;
  dateRangeStart: string;
  dateRangeEnd: string;
  totalAmount: number;
  generatedByName: string | null;
  generatedAt: string;
}

interface PreviewExpenseItem {
  expenseId: number;
  description: string;
  amount: number;
  category: string | null;
  dateIncurred: string;
}

const categoryOptions = [
  { value: 'Food', label: 'Food' },
  { value: 'Supplies', label: 'Supplies' },
  { value: 'Printing', label: 'Printing' },
  { value: 'Venue', label: 'Venue' },
  { value: 'Transportation', label: 'Transportation' },
  { value: 'Other', label: 'Other' },
];

const statusFilterOptions = [
  { value: 'all', label: 'All statuses' },
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
];

const categoryFilterOptions = [{ value: 'all', label: 'All categories' }, ...categoryOptions];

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

export function ExpensesAndReportsPage() {
  const [activeTab, setActiveTab] = useState<'expenses' | 'reports'>('expenses');
  const [expenses, setExpenses] = useState<ExpenseItem[]>([]);
  const [reports, setReports] = useState<ReportSummaryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [expenseSearch, setExpenseSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [reportSearch, setReportSearch] = useState('');

  const [drawerMode, setDrawerMode] = useState<'add' | 'edit' | null>(null);
  const [editingExpense, setEditingExpense] = useState<ExpenseItem | null>(null);
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Food');
  const [occasion, setOccasion] = useState('');
  const [dateIncurred, setDateIncurred] = useState('');
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [viewingExpense, setViewingExpense] = useState<ExpenseItem | null>(null);
  const [pendingAction, setPendingAction] = useState<{
    expense: ExpenseItem;
    status: 'approved' | 'rejected';
  } | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const [reportDrawerOpen, setReportDrawerOpen] = useState(false);
  const [reportStep, setReportStep] = useState<1 | 2>(1);
  const [reportStartDate, setReportStartDate] = useState('');
  const [reportEndDate, setReportEndDate] = useState('');
  const [previewItems, setPreviewItems] = useState<PreviewExpenseItem[]>([]);
  const [previewTotal, setPreviewTotal] = useState(0);
  const [reportError, setReportError] = useState<string | null>(null);
  const [reportLoading, setReportLoading] = useState(false);

  async function loadData() {
    setLoading(true);
    try {
      const [expRes, repRes] = await Promise.all([
        apiClient.get<{ success: boolean; data: ExpenseItem[] }>('/officer/expenses'),
        apiClient.get<{ success: boolean; data: ReportSummaryItem[] }>('/officer/reports'),
      ]);
      setExpenses(expRes.data.data);
      setReports(repRes.data.data);
      setError(null);
    } catch {
      setError('Unable to load expenses and reports.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  function openAddDrawer() {
    setEditingExpense(null);
    setDescription('');
    setAmount('');
    setCategory('Food');
    setOccasion('');
    setDateIncurred('');
    setReceiptFile(null);
    setFormError(null);
    setDrawerMode('add');
  }

  function openEditDrawer(item: ExpenseItem) {
    setEditingExpense(item);
    setDescription(item.description);
    setAmount(String(item.amount));
    setCategory(item.category ?? 'Food');
    setOccasion(item.occasion ?? '');
    setDateIncurred(item.dateIncurred.slice(0, 10));
    setReceiptFile(null);
    setFormError(null);
    setDrawerMode('edit');
  }

  async function handleSaveExpense(e: FormEvent) {
    e.preventDefault();
    setFormError(null);

    if (!dateIncurred) {
      setFormError('Please select a date.');
      return;
    }

    const formData = new FormData();
    formData.append('description', description);
    formData.append('amount', amount);
    formData.append('category', category);
    formData.append('occasion', occasion);
    formData.append('dateIncurred', dateIncurred);
    if (receiptFile) {
      formData.append('receipt', receiptFile);
    }

    setSubmitting(true);
    try {
      if (drawerMode === 'add') {
        await apiClient.post('/officer/expenses', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      } else if (drawerMode === 'edit' && editingExpense) {
        await apiClient.patch(`/officer/expenses/${editingExpense.expenseId}`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      }
      setDrawerMode(null);
      await loadData();
    } catch {
      setFormError('Unable to save expense.');
    } finally {
      setSubmitting(false);
    }
  }

  async function confirmExpenseStatus() {
    if (!pendingAction) return;
    setActionLoading(true);
    try {
      await apiClient.patch(`/officer/expenses/${pendingAction.expense.expenseId}/status`, {
        status: pendingAction.status,
      });
      setPendingAction(null);
      await loadData();
    } catch {
      setError('Unable to update expense status.');
      setPendingAction(null);
    } finally {
      setActionLoading(false);
    }
  }

  async function handlePreviewReport(e: FormEvent) {
    e.preventDefault();
    setReportError(null);
    if (!reportStartDate || !reportEndDate) {
      setReportError('Please select start and end dates.');
      return;
    }

    setReportLoading(true);
    try {
      const res = await apiClient.get<{
        success: boolean;
        data: { items: PreviewExpenseItem[]; totalAmount: number };
      }>('/officer/reports/preview', {
        params: { startDate: reportStartDate, endDate: reportEndDate },
      });
      setPreviewItems(res.data.data.items);
      setPreviewTotal(res.data.data.totalAmount);
      setReportStep(2);
    } catch {
      setReportError('Unable to preview report.');
    } finally {
      setReportLoading(false);
    }
  }

  async function handlePublishReport() {
    setReportError(null);
    setReportLoading(true);
    try {
      await apiClient.post('/officer/reports', {
        startDate: reportStartDate,
        endDate: reportEndDate,
      });
      setReportDrawerOpen(false);
      setReportStep(1);
      setReportStartDate('');
      setReportEndDate('');
      await loadData();
    } catch {
      setReportError('Unable to publish report.');
    } finally {
      setReportLoading(false);
    }
  }

  const filteredExpenses = expenses.filter((exp) => {
    const q = expenseSearch.toLowerCase();
    const matchesSearch =
      exp.description.toLowerCase().includes(q) || (exp.occasion ?? '').toLowerCase().includes(q);
    const matchesStatus = statusFilter === 'all' || exp.status === statusFilter;
    const matchesCategory = categoryFilter === 'all' || exp.category === categoryFilter;
    return matchesSearch && matchesStatus && matchesCategory;
  });

  const filteredReports = reports.filter((rep) => {
    const q = reportSearch.toLowerCase();
    return (
      rep.termName.toLowerCase().includes(q) ||
      (rep.generatedByName ?? '').toLowerCase().includes(q)
    );
  });

  return (
    <OfficerPageShell
      title="Expenses and Reports"
      description="Review expenses, check receipts, and prepare liquidation reports."
    >
      <div className="flex items-center gap-2 mb-6">
        <button
          type="button"
          onClick={() => setActiveTab('expenses')}
          className={`px-4 py-2 label font-semibold rounded-none border motion-fast ${
            activeTab === 'expenses'
              ? 'bg-black text-white border-black'
              : 'bg-white text-neutral-600 border-neutral-300 hover:border-black hover:text-black'
          }`}
        >
          Expenses
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('reports')}
          className={`px-4 py-2 label font-semibold rounded-none border motion-fast ${
            activeTab === 'reports'
              ? 'bg-black text-white border-black'
              : 'bg-white text-neutral-600 border-neutral-300 hover:border-black hover:text-black'
          }`}
        >
          Reports
        </button>
      </div>

      {error && <p className="body-sm text-neutral-700 mb-4">{error}</p>}

      {activeTab === 'expenses' ? (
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
                  placeholder="Search expenses..."
                  value={expenseSearch}
                  onChange={(e) => setExpenseSearch(e.target.value)}
                  className="w-full border border-neutral-300 bg-white pl-9 pr-3 py-2 body-sm text-black rounded-none focus:outline-none focus:border-black"
                />
              </div>

              <Select
                value={statusFilter}
                onChange={setStatusFilter}
                options={statusFilterOptions}
              />
              <Select
                value={categoryFilter}
                onChange={setCategoryFilter}
                options={categoryFilterOptions}
              />
            </div>

            <button
              type="button"
              onClick={openAddDrawer}
              className="bg-black text-white px-4 py-2 label font-semibold rounded-none flex items-center gap-2 motion-fast hover:bg-neutral-800"
            >
              <Plus size={16} weight="bold" />
              ADD EXPENSE
            </button>
          </div>

          <div className="border border-neutral-200 overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-neutral-100 border-b border-neutral-200">
                  <th className="px-4 py-3 caption tracking-wider text-neutral-600 font-semibold">
                    DATE
                  </th>
                  <th className="px-4 py-3 caption tracking-wider text-neutral-600 font-semibold">
                    DESCRIPTION
                  </th>
                  <th className="px-4 py-3 caption tracking-wider text-neutral-600 font-semibold">
                    CATEGORY
                  </th>
                  <th className="px-4 py-3 caption tracking-wider text-neutral-600 font-semibold">
                    OCCASION
                  </th>
                  <th className="px-4 py-3 caption tracking-wider text-neutral-600 font-semibold">
                    AMOUNT
                  </th>
                  <th className="px-4 py-3 caption tracking-wider text-neutral-600 font-semibold">
                    STATUS
                  </th>
                  <th className="px-4 py-3 caption tracking-wider text-neutral-600 font-semibold">
                    ENTERED BY
                  </th>
                  <th className="px-4 py-3 caption tracking-wider text-neutral-600 font-semibold">
                    ACTIONS
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200">
                {loading ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-6 body-sm text-neutral-500 text-center">
                      Loading...
                    </td>
                  </tr>
                ) : filteredExpenses.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-6 body-sm text-neutral-500 text-center">
                      No expenses found.
                    </td>
                  </tr>
                ) : (
                  filteredExpenses.map((exp) => (
                    <tr key={exp.expenseId} className="hover:bg-neutral-50 motion-fast">
                      <td className="px-4 py-3.5 body-sm text-neutral-700 whitespace-nowrap">
                        {formatDate(exp.dateIncurred)}
                      </td>
                      <td className="px-4 py-3.5 body-sm font-medium text-black">
                        {exp.description}
                      </td>
                      <td className="px-4 py-3.5 body-sm text-neutral-700">
                        {exp.category ?? '—'}
                      </td>
                      <td className="px-4 py-3.5 body-sm text-neutral-700">
                        {exp.occasion ?? '—'}
                      </td>
                      <td className="px-4 py-3.5 body-sm font-medium text-black whitespace-nowrap">
                        {formatMoney(exp.amount)}
                      </td>
                      <td className="px-4 py-3.5">
                        {exp.status === 'approved' ? (
                          <span className="inline-block bg-black text-white px-2.5 py-1 caption font-semibold rounded-none">
                            APPROVED
                          </span>
                        ) : exp.status === 'rejected' ? (
                          <span className="inline-block border border-dashed border-neutral-400 text-neutral-500 px-2.5 py-1 caption rounded-none">
                            REJECTED
                          </span>
                        ) : (
                          <span className="inline-block border border-neutral-300 text-black px-2.5 py-1 caption font-semibold rounded-none">
                            PENDING
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 body-sm text-neutral-700">
                        {exp.enteredByName ?? '—'}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEditDrawer(exp)}
                            className="border border-neutral-300 px-2.5 py-1.5 label text-black rounded-none inline-flex items-center gap-1.5 motion-fast hover:border-black hover:bg-neutral-100"
                          >
                            <PencilSimple size={14} />
                            Edit
                          </button>

                          <button
                            type="button"
                            onClick={() => setViewingExpense(exp)}
                            className="border border-neutral-300 px-2.5 py-1.5 label text-black rounded-none inline-flex items-center gap-1.5 motion-fast hover:border-black hover:bg-neutral-100"
                          >
                            <Receipt size={14} />
                            View receipt
                          </button>

                          {exp.status === 'pending' && (
                            <>
                              <button
                                type="button"
                                onClick={() =>
                                  setPendingAction({ expense: exp, status: 'approved' })
                                }
                                className="border border-neutral-300 px-2.5 py-1.5 label text-black rounded-none inline-flex items-center gap-1.5 motion-fast hover:border-black hover:bg-neutral-100"
                              >
                                <Check size={14} />
                                Approve
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setPendingAction({ expense: exp, status: 'rejected' })
                                }
                                className="border border-neutral-300 px-2.5 py-1.5 label text-black rounded-none inline-flex items-center gap-1.5 motion-fast hover:border-black hover:bg-neutral-100"
                              >
                                <X size={14} />
                                Reject
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <div className="relative flex-1 min-w-[220px] max-w-md">
              <MagnifyingGlass
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400"
              />
              <input
                type="text"
                placeholder="Search reports..."
                value={reportSearch}
                onChange={(e) => setReportSearch(e.target.value)}
                className="w-full border border-neutral-300 bg-white pl-9 pr-3 py-2 body-sm text-black rounded-none focus:outline-none focus:border-black"
              />
            </div>

            <button
              type="button"
              onClick={() => {
                setReportStep(1);
                setReportError(null);
                setReportDrawerOpen(true);
              }}
              className="bg-black text-white px-4 py-2 label font-semibold rounded-none flex items-center gap-2 motion-fast hover:bg-neutral-800"
            >
              <FileText size={16} weight="bold" />
              GENERATE REPORT
            </button>
          </div>

          <div className="space-y-3">
            {loading ? (
              <p className="body-sm text-neutral-500">Loading...</p>
            ) : filteredReports.length === 0 ? (
              <div className="border border-neutral-200 p-8 text-center">
                <p className="body-sm text-neutral-500">No published reports yet.</p>
              </div>
            ) : (
              filteredReports.map((rep) => (
                <Link
                  key={rep.reportId}
                  to={`/officer/expenses/reports/${rep.reportId}`}
                  className="flex items-center justify-between border border-neutral-200 p-5 bg-white hover:border-black motion-fast rounded-none"
                >
                  <div>
                    <span className="inline-block bg-black text-white px-2.5 py-1 caption font-semibold rounded-none mb-2">
                      PUBLISHED
                    </span>
                    <p className="body-base font-semibold text-black">{rep.termName}</p>
                    <p className="body-sm text-neutral-600 mt-0.5">
                      {formatDate(rep.dateRangeStart)} to {formatDate(rep.dateRangeEnd)}
                    </p>
                    <p className="caption text-neutral-500 mt-1">
                      Generated {formatDate(rep.generatedAt)} by {rep.generatedByName ?? 'Officer'}
                    </p>
                  </div>

                  <div className="flex items-center gap-4">
                    <span className="heading-4 text-black">{formatMoney(rep.totalAmount)}</span>
                    <span className="border border-neutral-300 p-2 text-black rounded-none">
                      <ArrowUpRight size={16} />
                    </span>
                  </div>
                </Link>
              ))
            )}
          </div>
        </>
      )}

      {drawerMode && (
        <div className="fixed inset-0 z-40 flex justify-end bg-black/40">
          <div className="w-full max-w-md bg-white h-full border-l border-neutral-200 p-6 overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-neutral-200">
              <h3 className="heading-4 text-black">
                {drawerMode === 'add' ? 'Add expense' : 'Edit expense'}
              </h3>
              <button
                type="button"
                onClick={() => setDrawerMode(null)}
                className="p-2 border border-neutral-300 text-black rounded-none hover:border-black motion-fast"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveExpense} className="mt-6 space-y-5">
              <div>
                <label htmlFor="exp-desc" className="label text-black block mb-1.5">
                  Description
                </label>
                <input
                  id="exp-desc"
                  type="text"
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full border border-neutral-300 bg-white px-3 py-2 body-sm text-black rounded-none focus:outline-none focus:border-black"
                />
              </div>

              <div>
                <label htmlFor="exp-amount" className="label text-black block mb-1.5">
                  Amount (₱)
                </label>
                <input
                  id="exp-amount"
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full border border-neutral-300 bg-white px-3 py-2 body-sm text-black rounded-none focus:outline-none focus:border-black"
                />
              </div>

              <div>
                <label className="label text-black block mb-1.5">Category</label>
                <Select value={category} onChange={setCategory} options={categoryOptions} />
              </div>

              <div>
                <label htmlFor="exp-occasion" className="label text-black block mb-1.5">
                  Occasion
                </label>
                <input
                  id="exp-occasion"
                  type="text"
                  value={occasion}
                  onChange={(e) => setOccasion(e.target.value)}
                  className="w-full border border-neutral-300 bg-white px-3 py-2 body-sm text-black rounded-none focus:outline-none focus:border-black"
                />
              </div>

              <div>
                <label className="label text-black block mb-1.5">Date incurred</label>
                <DatePicker value={dateIncurred} onChange={setDateIncurred} />
              </div>

              <div>
                <label className="label text-black block mb-1.5">Receipt image (optional)</label>
                <label className="flex items-center gap-2 border border-dashed border-neutral-300 px-3 py-3 cursor-pointer hover:border-black motion-fast">
                  <UploadSimple size={16} className="text-neutral-600" />
                  <span className="body-sm text-neutral-600 truncate">
                    {receiptFile ? receiptFile.name : 'Choose image file'}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setReceiptFile(e.target.files?.[0] ?? null)}
                    className="hidden"
                  />
                </label>
              </div>

              {formError && <p className="body-sm text-neutral-700">{formError}</p>}

              <button
                type="submit"
                disabled={submitting}
                className="bg-black text-white px-4 py-2.5 label font-semibold rounded-none inline-flex items-center gap-2 motion-fast hover:bg-neutral-800 disabled:opacity-50"
              >
                <Plus size={16} weight="bold" />
                {submitting ? 'SAVING...' : drawerMode === 'add' ? 'ADD EXPENSE' : 'SAVE CHANGES'}
              </button>
            </form>
          </div>
        </div>
      )}

      {viewingExpense && (
        <div className="fixed inset-0 z-40 flex justify-end bg-black/40">
          <div className="w-full max-w-md bg-white h-full border-l border-neutral-200 p-6 overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-neutral-200">
              <h3 className="heading-4 text-black">Expense details</h3>
              <button
                type="button"
                onClick={() => setViewingExpense(null)}
                className="p-2 border border-neutral-300 text-black rounded-none hover:border-black motion-fast"
              >
                <X size={16} />
              </button>
            </div>

            <div className="mt-6 border border-neutral-200 divide-y divide-neutral-200">
              <div className="flex justify-between px-4 py-3 body-sm">
                <span className="text-neutral-500">Description</span>
                <span className="font-medium text-black">{viewingExpense.description}</span>
              </div>
              <div className="flex justify-between px-4 py-3 body-sm">
                <span className="text-neutral-500">Amount</span>
                <span className="font-medium text-black">{formatMoney(viewingExpense.amount)}</span>
              </div>
              <div className="flex justify-between px-4 py-3 body-sm">
                <span className="text-neutral-500">Category</span>
                <span className="text-black">{viewingExpense.category ?? '—'}</span>
              </div>
              <div className="flex justify-between px-4 py-3 body-sm">
                <span className="text-neutral-500">Occasion</span>
                <span className="text-black">{viewingExpense.occasion ?? '—'}</span>
              </div>
              <div className="flex justify-between px-4 py-3 body-sm">
                <span className="text-neutral-500">Date incurred</span>
                <span className="text-black">{formatDate(viewingExpense.dateIncurred)}</span>
              </div>
              <div className="flex justify-between px-4 py-3 body-sm">
                <span className="text-neutral-500">Entered by</span>
                <span className="text-black">{viewingExpense.enteredByName ?? '—'}</span>
              </div>
              <div className="flex justify-between px-4 py-3 body-sm">
                <span className="text-neutral-500">Approved by</span>
                <span className="text-black">{viewingExpense.approvedByName ?? '—'}</span>
              </div>
            </div>

            <div className="mt-6">
              <h4 className="label text-black mb-2">Receipt</h4>
              {viewingExpense.receiptImageUrl ? (
                <img
                  src={viewingExpense.receiptImageUrl}
                  alt={viewingExpense.description}
                  className="w-full border border-neutral-200 object-contain max-h-96"
                />
              ) : (
                <div className="border border-neutral-200 p-6 text-center">
                  <p className="body-sm text-neutral-500">No receipt attached.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {reportDrawerOpen && (
        <div className="fixed inset-0 z-40 flex justify-end bg-black/40">
          <div className="w-full max-w-lg bg-white h-full border-l border-neutral-200 p-6 overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-neutral-200">
              <h3 className="heading-4 text-black">
                {reportStep === 1 ? 'Generate report' : 'Preview report'}
              </h3>
              <button
                type="button"
                onClick={() => setReportDrawerOpen(false)}
                className="p-2 border border-neutral-300 text-black rounded-none hover:border-black motion-fast"
              >
                <X size={16} />
              </button>
            </div>

            {reportStep === 1 ? (
              <form onSubmit={handlePreviewReport} className="mt-6 space-y-5">
                <div>
                  <label className="label text-black block mb-1.5">Start date</label>
                  <DatePicker
                    value={reportStartDate}
                    onChange={(val) => {
                      setReportStartDate(val);
                      if (reportEndDate && reportEndDate < val) {
                        setReportEndDate('');
                      }
                    }}
                  />
                </div>

                <div>
                  <label className="label text-black block mb-1.5">End date</label>
                  <DatePicker
                    value={reportEndDate}
                    onChange={setReportEndDate}
                    minDate={reportStartDate}
                  />
                </div>

                {reportError && <p className="body-sm text-neutral-700">{reportError}</p>}

                <button
                  type="submit"
                  disabled={reportLoading}
                  className="bg-black text-white px-4 py-2.5 label font-semibold rounded-none inline-flex items-center gap-2 motion-fast hover:bg-neutral-800 disabled:opacity-50"
                >
                  <Eye size={16} />
                  {reportLoading ? 'LOADING...' : 'PREVIEW REPORT'}
                </button>
              </form>
            ) : (
              <div className="mt-6">
                <p className="body-sm text-neutral-600 mb-4">
                  {formatDate(reportStartDate)} to {formatDate(reportEndDate)}
                </p>

                {previewItems.length === 0 ? (
                  <div className="border border-neutral-200 p-6 text-center mb-6">
                    <p className="body-sm text-neutral-600">
                      No approved expenses found in this date range.
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="border border-neutral-200 mb-4 max-h-80 overflow-y-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-neutral-100 border-b border-neutral-200">
                            <th className="px-3 py-2 caption font-semibold text-neutral-600">
                              DATE
                            </th>
                            <th className="px-3 py-2 caption font-semibold text-neutral-600">
                              DESCRIPTION
                            </th>
                            <th className="px-3 py-2 caption font-semibold text-neutral-600">
                              AMOUNT
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-neutral-200">
                          {previewItems.map((item) => (
                            <tr key={item.expenseId}>
                              <td className="px-3 py-2 body-sm text-neutral-700 whitespace-nowrap">
                                {formatDate(item.dateIncurred)}
                              </td>
                              <td className="px-3 py-2 body-sm text-black">{item.description}</td>
                              <td className="px-3 py-2 body-sm font-medium text-black whitespace-nowrap">
                                {formatMoney(item.amount)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <div className="flex justify-between items-center border border-neutral-200 px-4 py-3 mb-4">
                      <span className="label text-neutral-600">Total</span>
                      <span className="heading-4 text-black">{formatMoney(previewTotal)}</span>
                    </div>
                  </>
                )}

                {reportError && <p className="body-sm text-neutral-700 mb-4">{reportError}</p>}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setReportStep(1)}
                    className="border border-neutral-300 px-4 py-2.5 label text-black rounded-none inline-flex items-center gap-1.5 hover:border-black"
                  >
                    <ArrowLeft size={14} />
                    BACK
                  </button>

                  {previewItems.length > 0 && (
                    <button
                      type="button"
                      disabled={reportLoading}
                      onClick={handlePublishReport}
                      className="bg-black text-white px-4 py-2.5 label font-semibold rounded-none inline-flex items-center gap-2 hover:bg-neutral-800 disabled:opacity-50"
                    >
                      <Check size={16} weight="bold" />
                      {reportLoading ? 'PUBLISHING...' : 'GENERATE AND PUBLISH'}
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(pendingAction)}
        title={pendingAction?.status === 'approved' ? 'Approve expense' : 'Reject expense'}
        message={
          pendingAction
            ? `${pendingAction.status === 'approved' ? 'Approve' : 'Reject'} "${pendingAction.expense.description}" (${formatMoney(pendingAction.expense.amount)})?`
            : ''
        }
        confirmLabel={pendingAction?.status === 'approved' ? 'Approve' : 'Reject'}
        loading={actionLoading}
        onConfirm={confirmExpenseStatus}
        onCancel={() => setPendingAction(null)}
      />
    </OfficerPageShell>
  );
}

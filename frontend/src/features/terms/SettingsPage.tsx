import { Check, MagnifyingGlass, Plus, X } from '@phosphor-icons/react';
import { type FormEvent, useEffect, useState } from 'react';
import { OfficerPageShell } from '../../components/officer/OfficerPageShell';
import { ConfirmModal } from '../../components/ui/ConfirmModal';
import { DatePicker } from '../../components/ui/DatePicker';
import { Select } from '../../components/ui/Select';
import { apiClient } from '../../lib/apiClient';

interface TermItem {
  termId: number;
  name: string;
  startDate: string;
  endDate: string;
  isActive: boolean;
}

const statusOptions = [
  { value: 'all', label: 'All statuses' },
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
];

function formatDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function SettingsPage() {
  const [terms, setTerms] = useState<TermItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [pendingTerm, setPendingTerm] = useState<TermItem | null>(null);
  const [activating, setActivating] = useState(false);

  const [name, setName] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function loadTerms() {
    try {
      const res = await apiClient.get<{ success: boolean; data: TermItem[] }>('/officer/terms');
      setTerms(res.data.data);
      setError(null);
    } catch {
      setError('Unable to load terms.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadTerms();
  }, []);

  async function handleAddTerm(e: FormEvent) {
    e.preventDefault();
    setFormError(null);

    if (!name.trim() || !startDate || !endDate) {
      setFormError('Please complete all fields.');
      return;
    }

    if (endDate < startDate) {
      setFormError('End date must be on or after start date.');
      return;
    }

    setSubmitting(true);
    try {
      await apiClient.post('/officer/terms', {
        name: name.trim(),
        startDate,
        endDate,
      });
      setName('');
      setStartDate('');
      setEndDate('');
      setDrawerOpen(false);
      await loadTerms();
    } catch {
      setFormError('Unable to create term.');
    } finally {
      setSubmitting(false);
    }
  }

  async function confirmActivate() {
    if (!pendingTerm) return;
    setActivating(true);
    setError(null);
    try {
      await apiClient.patch(`/officer/terms/${pendingTerm.termId}/activate`);
      setPendingTerm(null);
      await loadTerms();
      window.dispatchEvent(new Event('active-term-updated'));
    } catch {
      setError('Unable to update active term.');
      setPendingTerm(null);
    } finally {
      setActivating(false);
    }
  }

  const filteredTerms = terms.filter((term) => {
    const matchesSearch = term.name.toLowerCase().includes(search.toLowerCase());
    const matchesStatus =
      statusFilter === 'all' ||
      (statusFilter === 'active' && term.isActive) ||
      (statusFilter === 'inactive' && !term.isActive);
    return matchesSearch && matchesStatus;
  });

  return (
    <OfficerPageShell
      title="Settings"
      description="Manage academic year dates and choose the active term."
    >
      <div className="mb-6">
        <h2 className="heading-4 text-black">Terms</h2>
        <p className="body-sm text-neutral-500 mt-1">Only one term can be active at a time.</p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <MagnifyingGlass
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400"
            />
            <input
              type="text"
              placeholder="Search terms..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full border border-neutral-300 bg-white pl-9 pr-3 py-2 body-sm text-black rounded-none focus:outline-none focus:border-black"
            />
          </div>

          <Select value={statusFilter} onChange={setStatusFilter} options={statusOptions} />
        </div>

        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="bg-black text-white px-4 py-2 label font-semibold rounded-none flex items-center gap-2 motion-fast hover:bg-neutral-800"
        >
          <Plus size={16} weight="bold" />
          ADD TERM
        </button>
      </div>

      {error && <p className="body-sm text-neutral-700 mb-4">{error}</p>}

      <div className="border border-neutral-200 overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-neutral-100 border-b border-neutral-200">
              <th className="px-4 py-3 caption tracking-wider text-neutral-600 font-semibold">
                TERM
              </th>
              <th className="px-4 py-3 caption tracking-wider text-neutral-600 font-semibold">
                START DATE
              </th>
              <th className="px-4 py-3 caption tracking-wider text-neutral-600 font-semibold">
                END DATE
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
            {loading ? (
              <tr>
                <td colSpan={5} className="px-4 py-6 body-sm text-neutral-500 text-center">
                  Loading...
                </td>
              </tr>
            ) : filteredTerms.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-6 body-sm text-neutral-500 text-center">
                  No terms found.
                </td>
              </tr>
            ) : (
              filteredTerms.map((term) => (
                <tr key={term.termId} className="hover:bg-neutral-50 motion-fast">
                  <td className="px-4 py-3.5 body-sm font-medium text-black">{term.name}</td>
                  <td className="px-4 py-3.5 body-sm text-neutral-700">
                    {formatDate(term.startDate)}
                  </td>
                  <td className="px-4 py-3.5 body-sm text-neutral-700">
                    {formatDate(term.endDate)}
                  </td>
                  <td className="px-4 py-3.5">
                    {term.isActive ? (
                      <span className="inline-block bg-black text-white px-2.5 py-1 caption font-semibold rounded-none">
                        ACTIVE
                      </span>
                    ) : (
                      <span className="inline-block border border-dashed border-neutral-300 text-neutral-500 px-2.5 py-1 caption rounded-none">
                        INACTIVE
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3.5">
                    {!term.isActive && (
                      <button
                        type="button"
                        onClick={() => setPendingTerm(term)}
                        className="border border-neutral-300 px-3 py-1.5 label text-black rounded-none inline-flex items-center gap-1.5 motion-fast hover:border-black hover:bg-neutral-100"
                      >
                        <Check size={14} />
                        Set as active
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {drawerOpen && (
        <div className="fixed inset-0 z-40 flex justify-end bg-black/40">
          <div className="w-full max-w-md bg-white h-full border-l border-neutral-200 p-6 flex flex-col justify-between overflow-y-auto">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-neutral-200">
                <h3 className="heading-4 text-black">Add term</h3>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="p-2 border border-neutral-300 text-black rounded-none hover:border-black motion-fast"
                >
                  <X size={16} />
                </button>
              </div>

              <form onSubmit={handleAddTerm} className="mt-6 space-y-5">
                <div>
                  <label htmlFor="term-name" className="label text-black block mb-1.5">
                    Term
                  </label>
                  <input
                    id="term-name"
                    type="text"
                    placeholder="AY 2026-2027"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full border border-neutral-300 bg-white px-3 py-2 body-sm text-black rounded-none focus:outline-none focus:border-black"
                  />
                </div>

                <div>
                  <label className="label text-black block mb-1.5">Start date</label>
                  <DatePicker
                    value={startDate}
                    onChange={(val) => {
                      setStartDate(val);
                      if (endDate && endDate < val) {
                        setEndDate('');
                      }
                    }}
                  />
                </div>

                <div>
                  <label className="label text-black block mb-1.5">End date</label>
                  <DatePicker value={endDate} onChange={setEndDate} minDate={startDate} />
                </div>

                {formError && <p className="body-sm text-neutral-700">{formError}</p>}

                <button
                  type="submit"
                  disabled={submitting}
                  className="bg-black text-white px-4 py-2.5 label font-semibold rounded-none inline-flex items-center gap-2 motion-fast hover:bg-neutral-800 disabled:opacity-50"
                >
                  <Plus size={16} weight="bold" />
                  {submitting ? 'ADDING...' : 'ADD TERM'}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(pendingTerm)}
        title="Set active term"
        message={
          pendingTerm
            ? `Switch the active term to ${pendingTerm.name}? All workspace data will scope to this term.`
            : ''
        }
        confirmLabel="Set as active"
        loading={activating}
        onConfirm={confirmActivate}
        onCancel={() => setPendingTerm(null)}
      />
    </OfficerPageShell>
  );
}

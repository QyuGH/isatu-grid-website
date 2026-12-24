import { Check, Eye, MagnifyingGlass, Warning, X } from '@phosphor-icons/react';
import { type FormEvent, useEffect, useState } from 'react';
import { OfficerPageShell } from '../../components/officer/OfficerPageShell';
import { ConfirmModal } from '../../components/ui/ConfirmModal';
import { Select } from '../../components/ui/Select';
import { apiClient } from '../../lib/apiClient';

interface PenaltyItem {
  penaltyId: number;
  userId: number;
  studentFirstName: string;
  studentLastName: string;
  studentIdNumber: string;
  studentYearLevel: number | null;
  studentSection: string | null;
  levelId: number;
  levelName: string;
  levelDescription: string | null;
  reason: string | null;
  dateIssued: string;
  status: 'active' | 'resolved';
  issuedByName: string | null;
  resolvedByName: string | null;
}

interface PenaltyLevelItem {
  levelId: number;
  levelName: string;
  description: string | null;
  requirements: string[];
}

interface MemberOption {
  userId: number;
  firstName: string;
  lastName: string;
  idNumber: string;
  isActive: boolean;
}

const yearOptions = [
  { value: 'all', label: 'All year levels' },
  { value: '1', label: 'First year' },
  { value: '2', label: 'Second year' },
  { value: '3', label: 'Third year' },
  { value: '4', label: 'Fourth year' },
];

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

export function PenaltiesPage() {
  const [activeTab, setActiveTab] = useState<'active' | 'resolved' | 'levels'>('active');
  const [penalties, setPenalties] = useState<PenaltyItem[]>([]);
  const [levels, setLevels] = useState<PenaltyLevelItem[]>([]);
  const [members, setMembers] = useState<MemberOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [levelFilter, setLevelFilter] = useState('all');
  const [yearFilter, setYearFilter] = useState('all');
  const [sectionFilter, setSectionFilter] = useState('all');

  const [issueDrawerOpen, setIssueDrawerOpen] = useState(false);
  const [studentQuery, setStudentQuery] = useState('');
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
  const [selectedLevelId, setSelectedLevelId] = useState('');
  const [reason, setReason] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [viewingPenalty, setViewingPenalty] = useState<PenaltyItem | null>(null);
  const [resolvingPenalty, setResolvingPenalty] = useState<PenaltyItem | null>(null);
  const [resolving, setResolving] = useState(false);

  async function loadData() {
    setLoading(true);
    try {
      const [penRes, lvlRes, memRes] = await Promise.all([
        apiClient.get<{ success: boolean; data: PenaltyItem[] }>('/officer/penalties'),
        apiClient.get<{ success: boolean; data: PenaltyLevelItem[] }>('/officer/penalties/levels'),
        apiClient.get<{ success: boolean; data: MemberOption[] }>('/officer/members'),
      ]);
      setPenalties(penRes.data.data);
      setLevels(lvlRes.data.data);
      setMembers(memRes.data.data.filter((m) => m.isActive));
      if (lvlRes.data.data.length > 0 && !selectedLevelId) {
        setSelectedLevelId(String(lvlRes.data.data[0].levelId));
      }
      setError(null);
    } catch {
      setError('Unable to load penalties.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  async function handleIssuePenalty(e: FormEvent) {
    e.preventDefault();
    setFormError(null);

    if (!selectedUserId) {
      setFormError('Please select a student.');
      return;
    }

    setSubmitting(true);
    try {
      await apiClient.post('/officer/penalties', {
        userId: selectedUserId,
        levelId: Number(selectedLevelId),
        reason,
      });
      setIssueDrawerOpen(false);
      setStudentQuery('');
      setSelectedUserId(null);
      setReason('');
      await loadData();
    } catch {
      setFormError('Unable to issue penalty.');
    } finally {
      setSubmitting(false);
    }
  }

  async function confirmResolve() {
    if (!resolvingPenalty) return;
    setResolving(true);
    try {
      await apiClient.patch(`/officer/penalties/${resolvingPenalty.penaltyId}/resolve`);
      setResolvingPenalty(null);
      await loadData();
    } catch {
      setError('Unable to resolve penalty.');
      setResolvingPenalty(null);
    } finally {
      setResolving(false);
    }
  }

  const levelFilterOptions = [
    { value: 'all', label: 'All levels' },
    ...levels.map((l) => ({
      value: String(l.levelId),
      label: l.description ? `${l.levelName} · ${l.description}` : l.levelName,
    })),
  ];

  const levelFormOptions = levels.map((l) => ({
    value: String(l.levelId),
    label: l.description ? `${l.levelName} · ${l.description}` : l.levelName,
  }));

  const uniqueSections = Array.from(
    new Set(penalties.map((p) => p.studentSection).filter((s): s is string => Boolean(s)))
  ).sort();

  const sectionOptions = [
    { value: 'all', label: 'All sections' },
    ...uniqueSections.map((s) => ({ value: s, label: s })),
  ];

  const filteredPenalties = penalties.filter((p) => {
    if (activeTab === 'active' && p.status !== 'active') return false;
    if (activeTab === 'resolved' && p.status !== 'resolved') return false;

    const q = search.toLowerCase();
    const matchesSearch =
      p.studentFirstName.toLowerCase().includes(q) ||
      p.studentLastName.toLowerCase().includes(q) ||
      p.studentIdNumber.toLowerCase().includes(q) ||
      (p.reason ?? '').toLowerCase().includes(q);
    const matchesLevel = levelFilter === 'all' || String(p.levelId) === levelFilter;
    const matchesYear = yearFilter === 'all' || String(p.studentYearLevel) === yearFilter;
    const matchesSection = sectionFilter === 'all' || p.studentSection === sectionFilter;

    return matchesSearch && matchesLevel && matchesYear && matchesSection;
  });

  const matchingStudents = studentQuery.trim()
    ? members
        .filter((m) => {
          const q = studentQuery.toLowerCase();
          return (
            m.firstName.toLowerCase().includes(q) ||
            m.lastName.toLowerCase().includes(q) ||
            m.idNumber.toLowerCase().includes(q)
          );
        })
        .slice(0, 6)
    : [];

  const activeLevelObj = levels.find((l) => String(l.levelId) === selectedLevelId);
  const viewingLevelObj = viewingPenalty
    ? levels.find((l) => l.levelId === viewingPenalty.levelId)
    : null;

  return (
    <OfficerPageShell
      title="Penalties"
      description="Track student standing and review remediation requirements."
    >
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('active')}
            className={`px-4 py-2 label font-semibold rounded-none border motion-fast ${
              activeTab === 'active'
                ? 'bg-black text-white border-black'
                : 'bg-white text-neutral-600 border-neutral-300 hover:border-black hover:text-black'
            }`}
          >
            Active
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('resolved')}
            className={`px-4 py-2 label font-semibold rounded-none border motion-fast ${
              activeTab === 'resolved'
                ? 'bg-black text-white border-black'
                : 'bg-white text-neutral-600 border-neutral-300 hover:border-black hover:text-black'
            }`}
          >
            Resolved
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('levels')}
            className={`px-4 py-2 label font-semibold rounded-none border motion-fast ${
              activeTab === 'levels'
                ? 'bg-black text-white border-black'
                : 'bg-white text-neutral-600 border-neutral-300 hover:border-black hover:text-black'
            }`}
          >
            Levels & Requirements
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            setFormError(null);
            setIssueDrawerOpen(true);
          }}
          className="bg-black text-white px-4 py-2 label font-semibold rounded-none flex items-center gap-2 motion-fast hover:bg-neutral-800"
        >
          <Warning size={16} weight="bold" />
          ISSUE PENALTY
        </button>
      </div>

      {error && <p className="body-sm text-neutral-700 mb-4">{error}</p>}

      {activeTab === 'levels' ? (
        <div className="border border-neutral-200 divide-y divide-neutral-200">
          {levels.map((lvl) => (
            <div key={lvl.levelId} className="p-5">
              <h3 className="heading-4 text-black">
                {lvl.levelName}
                {lvl.description ? ` · ${lvl.description}` : ''}
              </h3>
              <ul className="mt-2 space-y-1 body-sm text-neutral-700">
                {lvl.requirements.map((req, idx) => (
                  <li key={idx}>{req}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3 mb-6">
            <div className="relative flex-1 min-w-[220px] max-w-md">
              <MagnifyingGlass
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400"
              />
              <input
                type="text"
                placeholder="Search students or reasons..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full border border-neutral-300 bg-white pl-9 pr-3 py-2 body-sm text-black rounded-none focus:outline-none focus:border-black"
              />
            </div>

            <Select value={levelFilter} onChange={setLevelFilter} options={levelFilterOptions} />
            <Select value={yearFilter} onChange={setYearFilter} options={yearOptions} />
            <Select value={sectionFilter} onChange={setSectionFilter} options={sectionOptions} />
          </div>

          <div className="border border-neutral-200 overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-neutral-100 border-b border-neutral-200">
                  <th className="px-4 py-3 caption tracking-wider text-neutral-600 font-semibold">
                    STUDENT
                  </th>
                  <th className="px-4 py-3 caption tracking-wider text-neutral-600 font-semibold">
                    YEAR & SECTION
                  </th>
                  <th className="px-4 py-3 caption tracking-wider text-neutral-600 font-semibold">
                    LEVEL
                  </th>
                  <th className="px-4 py-3 caption tracking-wider text-neutral-600 font-semibold">
                    REASON
                  </th>
                  <th className="px-4 py-3 caption tracking-wider text-neutral-600 font-semibold">
                    DATE ISSUED
                  </th>
                  <th className="px-4 py-3 caption tracking-wider text-neutral-600 font-semibold">
                    STATUS
                  </th>
                  <th className="px-4 py-3 caption tracking-wider text-neutral-600 font-semibold">
                    ISSUED BY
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
                ) : filteredPenalties.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-6 body-sm text-neutral-500 text-center">
                      No penalties found.
                    </td>
                  </tr>
                ) : (
                  filteredPenalties.map((p) => (
                    <tr key={p.penaltyId} className="hover:bg-neutral-50 motion-fast">
                      <td className="px-4 py-3.5 body-sm font-medium text-black">
                        {p.studentFirstName} {p.studentLastName}
                      </td>
                      <td className="px-4 py-3.5 body-sm text-neutral-700">
                        {formatYearSection(p.studentYearLevel, p.studentSection)}
                      </td>
                      <td className="px-4 py-3.5 body-sm text-neutral-700">
                        {p.levelName}
                        {p.levelDescription ? ` · ${p.levelDescription}` : ''}
                      </td>
                      <td className="px-4 py-3.5 body-sm text-neutral-700">{p.reason ?? '—'}</td>
                      <td className="px-4 py-3.5 body-sm text-neutral-700 whitespace-nowrap">
                        {formatDate(p.dateIssued)}
                      </td>
                      <td className="px-4 py-3.5">
                        {p.status === 'active' ? (
                          <span className="inline-block bg-black text-white px-2.5 py-1 caption font-semibold rounded-none">
                            ACTIVE
                          </span>
                        ) : (
                          <span className="inline-block border border-neutral-400 text-black px-2.5 py-1 caption font-semibold rounded-none">
                            RESOLVED
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 body-sm text-neutral-700">
                        {p.issuedByName ?? '—'}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setViewingPenalty(p)}
                            className="border border-neutral-300 px-2.5 py-1.5 label text-black rounded-none inline-flex items-center gap-1.5 motion-fast hover:border-black hover:bg-neutral-100"
                          >
                            <Eye size={14} />
                            View
                          </button>

                          {p.status === 'active' && (
                            <button
                              type="button"
                              onClick={() => setResolvingPenalty(p)}
                              className="border border-neutral-300 px-2.5 py-1.5 label text-black rounded-none inline-flex items-center gap-1.5 motion-fast hover:border-black hover:bg-neutral-100"
                            >
                              <Check size={14} />
                              Mark as resolved
                            </button>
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
      )}

      {issueDrawerOpen && (
        <div className="fixed inset-0 z-40 flex justify-end bg-black/40">
          <div className="w-full max-w-md bg-white h-full border-l border-neutral-200 p-6 overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-neutral-200">
              <h3 className="heading-4 text-black">Issue penalty</h3>
              <button
                type="button"
                onClick={() => setIssueDrawerOpen(false)}
                className="p-2 border border-neutral-300 text-black rounded-none hover:border-black motion-fast"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleIssuePenalty} className="mt-6 space-y-5">
              <div>
                <label htmlFor="pen-student" className="label text-black block mb-1.5">
                  Search student by name or ID
                </label>
                <input
                  id="pen-student"
                  type="text"
                  value={studentQuery}
                  onChange={(e) => {
                    setStudentQuery(e.target.value);
                    setSelectedUserId(null);
                  }}
                  className="w-full border border-neutral-300 bg-white px-3 py-2 body-sm text-black rounded-none focus:outline-none focus:border-black"
                />

                {matchingStudents.length > 0 && !selectedUserId && (
                  <div className="border border-neutral-300 border-t-0 divide-y divide-neutral-200 max-h-40 overflow-y-auto">
                    {matchingStudents.map((m) => (
                      <button
                        key={m.userId}
                        type="button"
                        onClick={() => {
                          setSelectedUserId(m.userId);
                          setStudentQuery(`${m.firstName} ${m.lastName} (${m.idNumber})`);
                        }}
                        className="w-full text-left px-3 py-2 body-sm hover:bg-neutral-100"
                      >
                        {m.firstName} {m.lastName} · {m.idNumber}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="label text-black block mb-1.5">Level</label>
                <Select
                  value={selectedLevelId}
                  onChange={setSelectedLevelId}
                  options={levelFormOptions}
                />
              </div>

              <div>
                <label htmlFor="pen-reason" className="label text-black block mb-1.5">
                  Reason
                </label>
                <textarea
                  id="pen-reason"
                  rows={3}
                  required
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="w-full border border-neutral-300 bg-white px-3 py-2 body-sm text-black rounded-none focus:outline-none focus:border-black"
                />
              </div>

              {activeLevelObj && (
                <div className="border border-neutral-200 p-4">
                  <p className="label text-black mb-1">Remediation requirement</p>
                  <ul className="space-y-1 body-sm text-neutral-700">
                    {activeLevelObj.requirements.map((req, idx) => (
                      <li key={idx}>{req}</li>
                    ))}
                  </ul>
                </div>
              )}

              {formError && <p className="body-sm text-neutral-700">{formError}</p>}

              <button
                type="submit"
                disabled={submitting}
                className="bg-black text-white px-4 py-2.5 label font-semibold rounded-none inline-flex items-center gap-2 motion-fast hover:bg-neutral-800 disabled:opacity-50"
              >
                <Warning size={16} weight="bold" />
                {submitting ? 'ISSUING...' : 'ISSUE PENALTY'}
              </button>
            </form>
          </div>
        </div>
      )}

      {viewingPenalty && (
        <div className="fixed inset-0 z-40 flex justify-end bg-black/40">
          <div className="w-full max-w-md bg-white h-full border-l border-neutral-200 p-6 overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-neutral-200">
              <h3 className="heading-4 text-black">Penalty details</h3>
              <button
                type="button"
                onClick={() => setViewingPenalty(null)}
                className="p-2 border border-neutral-300 text-black rounded-none hover:border-black motion-fast"
              >
                <X size={16} />
              </button>
            </div>

            <p className="body-base font-semibold text-black mt-5">
              {viewingPenalty.studentFirstName} {viewingPenalty.studentLastName}
            </p>
            <p className="body-sm text-neutral-500">
              {viewingPenalty.studentIdNumber} ·{' '}
              {formatYearSection(viewingPenalty.studentYearLevel, viewingPenalty.studentSection)}
            </p>

            <div className="mt-5 border border-neutral-200 divide-y divide-neutral-200">
              <div className="flex justify-between px-4 py-3 body-sm">
                <span className="text-neutral-500">Level</span>
                <span className="font-medium text-black">
                  {viewingPenalty.levelName}
                  {viewingPenalty.levelDescription ? ` · ${viewingPenalty.levelDescription}` : ''}
                </span>
              </div>
              <div className="flex justify-between px-4 py-3 body-sm gap-4">
                <span className="text-neutral-500 shrink-0">Reason</span>
                <span className="text-black text-right">{viewingPenalty.reason ?? '—'}</span>
              </div>
              <div className="flex justify-between px-4 py-3 body-sm">
                <span className="text-neutral-500">Date issued</span>
                <span className="text-black">{formatDate(viewingPenalty.dateIssued)}</span>
              </div>
              <div className="flex justify-between px-4 py-3 body-sm">
                <span className="text-neutral-500">Status</span>
                <span className="font-medium text-black uppercase">{viewingPenalty.status}</span>
              </div>
              <div className="flex justify-between px-4 py-3 body-sm">
                <span className="text-neutral-500">Issued by</span>
                <span className="text-black">{viewingPenalty.issuedByName ?? '—'}</span>
              </div>
              {viewingPenalty.status === 'resolved' && (
                <div className="flex justify-between px-4 py-3 body-sm">
                  <span className="text-neutral-500">Resolved by</span>
                  <span className="text-black">{viewingPenalty.resolvedByName ?? '—'}</span>
                </div>
              )}
            </div>

            {viewingLevelObj && (
              <div className="mt-5 border border-neutral-200 p-4">
                <p className="label text-black mb-1">Remediation requirement</p>
                <ul className="space-y-1 body-sm text-neutral-700">
                  {viewingLevelObj.requirements.map((req, idx) => (
                    <li key={idx}>{req}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(resolvingPenalty)}
        title="Mark as resolved"
        message={
          resolvingPenalty
            ? `Resolve penalty for ${resolvingPenalty.studentFirstName} ${resolvingPenalty.studentLastName}?`
            : ''
        }
        confirmLabel="Mark as resolved"
        loading={resolving}
        onConfirm={confirmResolve}
        onCancel={() => setResolvingPenalty(null)}
      />
    </OfficerPageShell>
  );
}

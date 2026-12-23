import {
  CheckCircle,
  DownloadSimple,
  MagnifyingGlass,
  Pause,
  PencilSimple,
  Play,
  Plus,
  UploadSimple,
  UserGear,
  X,
} from '@phosphor-icons/react';
import { type ChangeEvent, type FormEvent, useEffect, useRef, useState } from 'react';
import { OfficerPageShell } from '../../components/officer/OfficerPageShell';
import { ConfirmModal } from '../../components/ui/ConfirmModal';
import { Select } from '../../components/ui/Select';
import { apiClient } from '../../lib/apiClient';

interface MemberItem {
  userId: number;
  email: string;
  idNumber: string;
  firstName: string;
  lastName: string;
  yearLevel: number | null;
  section: string | null;
  isActive: boolean;
  position: string | null;
}

interface ImportErrorItem {
  row: number;
  idNumber: string;
  message: string;
}

const yearOptions = [
  { value: 'all', label: 'All year levels' },
  { value: '1', label: 'First year' },
  { value: '2', label: 'Second year' },
  { value: '3', label: 'Third year' },
  { value: '4', label: 'Fourth year' },
];

const formYearOptions = yearOptions.slice(1);

const statusOptions = [
  { value: 'all', label: 'All statuses' },
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
];

function formatYearSection(yearLevel: number | null, section: string | null): string {
  if (!yearLevel && !section) return '—';
  return `${yearLevel ?? ''}${section ?? ''}`;
}

function formatIdInput(raw: string): string {
  const clean = raw.toUpperCase().replace(/[^0-9A-Z]/g, '');
  const digits = clean.slice(0, 8).replace(/[^0-9]/g, '');
  const letter = clean.slice(8, 9).replace(/[^A-Z]/g, '');

  if (digits.length <= 4) {
    return digits;
  }
  if (digits.length < 8) {
    return `${digits.slice(0, 4)}-${digits.slice(4)}`;
  }
  return letter
    ? `${digits.slice(0, 4)}-${digits.slice(4, 8)}-${letter}`
    : `${digits.slice(0, 4)}-${digits.slice(4, 8)}-`;
}

export function MembersPage() {
  const [members, setMembers] = useState<MemberItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [yearFilter, setYearFilter] = useState('all');
  const [sectionFilter, setSectionFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const [drawerMode, setDrawerMode] = useState<'add' | 'edit' | null>(null);
  const [editingMember, setEditingMember] = useState<MemberItem | null>(null);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [idNumber, setIdNumber] = useState('');
  const [yearLevel, setYearLevel] = useState('1');
  const [section, setSection] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [positionMember, setPositionMember] = useState<MemberItem | null>(null);
  const [positionValue, setPositionValue] = useState('');
  const [positionSaving, setPositionSaving] = useState(false);

  const [statusMember, setStatusMember] = useState<MemberItem | null>(null);
  const [statusSaving, setStatusSaving] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<{
    success: boolean;
    totalRows: number;
    importedCount?: number;
    errors?: ImportErrorItem[];
  } | null>(null);

  async function loadMembers() {
    try {
      const res = await apiClient.get<{ success: boolean; data: MemberItem[] }>('/officer/members');
      setMembers(res.data.data);
      setError(null);
    } catch {
      setError('Unable to load members.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadMembers();
  }, []);

  function openAddDrawer() {
    setEditingMember(null);
    setFirstName('');
    setLastName('');
    setIdNumber('');
    setYearLevel('1');
    setSection('');
    setFormError(null);
    setDrawerMode('add');
  }

  function openEditDrawer(member: MemberItem) {
    setEditingMember(member);
    setFirstName(member.firstName);
    setLastName(member.lastName);
    setIdNumber(member.idNumber);
    setYearLevel(String(member.yearLevel ?? 1));
    setSection(member.section ?? '');
    setFormError(null);
    setDrawerMode('edit');
  }

  async function handleSaveMember(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    setSubmitting(true);

    try {
      const payload = {
        firstName,
        lastName,
        idNumber,
        yearLevel: Number(yearLevel),
        section,
      };

      if (drawerMode === 'add') {
        await apiClient.post('/officer/members', payload);
      } else if (drawerMode === 'edit' && editingMember) {
        await apiClient.patch(`/officer/members/${editingMember.userId}`, payload);
      }

      setDrawerMode(null);
      await loadMembers();
    } catch {
      setFormError('Unable to save member. Check that the ID number is valid and unique.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSavePosition(e: FormEvent) {
    e.preventDefault();
    if (!positionMember) return;
    setPositionSaving(true);
    try {
      await apiClient.put(`/officer/members/${positionMember.userId}/position`, {
        position: positionValue,
      });
      setPositionMember(null);
      await loadMembers();
    } catch {
      setError('Unable to update officer position.');
    } finally {
      setPositionSaving(false);
    }
  }

  async function confirmToggleStatus() {
    if (!statusMember) return;
    setStatusSaving(true);
    try {
      await apiClient.patch(`/officer/members/${statusMember.userId}/status`, {
        isActive: !statusMember.isActive,
      });
      setStatusMember(null);
      await loadMembers();
    } catch {
      setError('Unable to update member status.');
      setStatusMember(null);
    } finally {
      setStatusSaving(false);
    }
  }

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';

    const formData = new FormData();
    formData.append('file', file);
    setImporting(true);

    try {
      const res = await apiClient.post<{
        success: boolean;
        data: { importedCount: number; totalRows: number };
      }>('/officer/members/import', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setImportResult({
        success: true,
        totalRows: res.data.data.totalRows,
        importedCount: res.data.data.importedCount,
      });
      await loadMembers();
    } catch (err: unknown) {
      const axiosErr = err as {
        response?: {
          data?: { error?: { details?: { totalRows: number; errors: ImportErrorItem[] } } };
        };
      };
      const details = axiosErr.response?.data?.error?.details;
      if (details?.errors) {
        setImportResult({
          success: false,
          totalRows: details.totalRows,
          errors: details.errors,
        });
      } else {
        setError('Unable to import CSV file.');
      }
    } finally {
      setImporting(false);
    }
  }

  function downloadErrorReport() {
    if (!importResult?.errors) return;
    const header = 'row,id_number,issue\n';
    const rows = importResult.errors
      .map((item) => `${item.row},"${item.idNumber}","${item.message}"`)
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'member-import-errors.csv';
    link.click();
    URL.revokeObjectURL(url);
  }

  function exportMembersCsv() {
    const header = 'first_name,last_name,id_number,year_level,section,email\n';
    const rows = filteredMembers
      .map(
        (m) =>
          `"${m.firstName}","${m.lastName}","${m.idNumber}",${m.yearLevel ?? ''},"${m.section ?? ''}","${m.email}"`
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'members.csv';
    link.click();
    URL.revokeObjectURL(url);
  }

  const uniqueSections = Array.from(
    new Set(members.map((m) => m.section).filter((s): s is string => Boolean(s)))
  ).sort();

  const sectionOptions = [
    { value: 'all', label: 'All sections' },
    ...uniqueSections.map((s) => ({ value: s, label: s })),
  ];

  const filteredMembers = members.filter((m) => {
    const q = search.toLowerCase();
    const matchesSearch =
      m.firstName.toLowerCase().includes(q) ||
      m.lastName.toLowerCase().includes(q) ||
      m.idNumber.toLowerCase().includes(q);
    const matchesYear = yearFilter === 'all' || String(m.yearLevel) === yearFilter;
    const matchesSection = sectionFilter === 'all' || m.section === sectionFilter;
    const matchesStatus =
      statusFilter === 'all' ||
      (statusFilter === 'active' && m.isActive) ||
      (statusFilter === 'inactive' && !m.isActive);
    return matchesSearch && matchesYear && matchesSection && matchesStatus;
  });

  return (
    <OfficerPageShell
      title="Members"
      description="Manage the student roster and officer assignments for the active term."
    >
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <MagnifyingGlass
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400"
            />
            <input
              type="text"
              placeholder="Search name or ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full border border-neutral-300 bg-white pl-9 pr-3 py-2 body-sm text-black rounded-none focus:outline-none focus:border-black"
            />
          </div>

          <Select value={yearFilter} onChange={setYearFilter} options={yearOptions} />
          <Select value={sectionFilter} onChange={setSectionFilter} options={sectionOptions} />
          <Select value={statusFilter} onChange={setStatusFilter} options={statusOptions} />
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={filteredMembers.length === 0}
            onClick={exportMembersCsv}
            className="border border-neutral-300 bg-white text-black px-4 py-2 label font-semibold rounded-none flex items-center gap-2 motion-fast hover:border-black disabled:opacity-50"
          >
            <DownloadSimple size={16} weight="bold" />
            EXPORT CSV
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".csv"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            disabled={importing}
            onClick={() => fileInputRef.current?.click()}
            className="border border-neutral-300 bg-white text-black px-4 py-2 label font-semibold rounded-none flex items-center gap-2 motion-fast hover:border-black disabled:opacity-50"
          >
            <UploadSimple size={16} weight="bold" />
            {importing ? 'IMPORTING...' : 'IMPORT CSV'}
          </button>

          <button
            type="button"
            onClick={openAddDrawer}
            className="bg-black text-white px-4 py-2 label font-semibold rounded-none flex items-center gap-2 motion-fast hover:bg-neutral-800"
          >
            <Plus size={16} weight="bold" />
            ADD MEMBER
          </button>
        </div>
      </div>

      {error && <p className="body-sm text-neutral-700 mb-4">{error}</p>}

      <div className="border border-neutral-200 overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-neutral-100 border-b border-neutral-200">
              <th className="px-4 py-3 caption tracking-wider text-neutral-600 font-semibold">
                NAME
              </th>
              <th className="px-4 py-3 caption tracking-wider text-neutral-600 font-semibold">
                ID NUMBER
              </th>
              <th className="px-4 py-3 caption tracking-wider text-neutral-600 font-semibold">
                YEAR & SECTION
              </th>
              <th className="px-4 py-3 caption tracking-wider text-neutral-600 font-semibold">
                STATUS
              </th>
              <th className="px-4 py-3 caption tracking-wider text-neutral-600 font-semibold">
                OFFICER POSITION
              </th>
              <th className="px-4 py-3 caption tracking-wider text-neutral-600 font-semibold">
                ACTIONS
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-200">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-6 body-sm text-neutral-500 text-center">
                  Loading...
                </td>
              </tr>
            ) : filteredMembers.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-6 body-sm text-neutral-500 text-center">
                  No members found.
                </td>
              </tr>
            ) : (
              filteredMembers.map((member) => (
                <tr key={member.userId} className="hover:bg-neutral-50 motion-fast">
                  <td className="px-4 py-3.5 body-sm font-medium text-black">
                    {member.firstName} {member.lastName}
                  </td>
                  <td className="px-4 py-3.5 body-sm text-neutral-700">{member.idNumber}</td>
                  <td className="px-4 py-3.5 body-sm text-neutral-700">
                    {formatYearSection(member.yearLevel, member.section)}
                  </td>
                  <td className="px-4 py-3.5">
                    {member.isActive ? (
                      <span className="inline-block bg-black text-white px-2.5 py-1 caption font-semibold rounded-none">
                        ACTIVE
                      </span>
                    ) : (
                      <span className="inline-block border border-dashed border-neutral-300 text-neutral-500 px-2.5 py-1 caption rounded-none">
                        INACTIVE
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3.5 body-sm text-neutral-700">{member.position ?? '—'}</td>
                  <td className="px-4 py-3.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEditDrawer(member)}
                        className="border border-neutral-300 px-2.5 py-1.5 label text-black rounded-none inline-flex items-center gap-1.5 motion-fast hover:border-black hover:bg-neutral-100"
                      >
                        <PencilSimple size={14} />
                        Edit
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setPositionMember(member);
                          setPositionValue(member.position ?? '');
                        }}
                        className="border border-neutral-300 px-2.5 py-1.5 label text-black rounded-none inline-flex items-center gap-1.5 motion-fast hover:border-black hover:bg-neutral-100"
                      >
                        <UserGear size={14} />
                        Assign position
                      </button>

                      <button
                        type="button"
                        onClick={() => setStatusMember(member)}
                        className="border border-neutral-300 px-2.5 py-1.5 label text-black rounded-none inline-flex items-center gap-1.5 motion-fast hover:border-black hover:bg-neutral-100"
                      >
                        {member.isActive ? <Pause size={14} /> : <Play size={14} />}
                        {member.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {drawerMode && (
        <div className="fixed inset-0 z-40 flex justify-end bg-black/40">
          <div className="w-full max-w-md bg-white h-full border-l border-neutral-200 p-6 overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-neutral-200">
              <h3 className="heading-4 text-black">
                {drawerMode === 'add' ? 'Add member' : 'Edit member'}
              </h3>
              <button
                type="button"
                onClick={() => setDrawerMode(null)}
                className="p-2 border border-neutral-300 text-black rounded-none hover:border-black motion-fast"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveMember} className="mt-6 space-y-5">
              <div>
                <label htmlFor="first-name" className="label text-black block mb-1.5">
                  First name
                </label>
                <input
                  id="first-name"
                  type="text"
                  required
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value.toUpperCase())}
                  className="w-full border border-neutral-300 bg-white px-3 py-2 body-sm text-black rounded-none focus:outline-none focus:border-black"
                />
              </div>

              <div>
                <label htmlFor="last-name" className="label text-black block mb-1.5">
                  Last name
                </label>
                <input
                  id="last-name"
                  type="text"
                  required
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value.toUpperCase())}
                  className="w-full border border-neutral-300 bg-white px-3 py-2 body-sm text-black rounded-none focus:outline-none focus:border-black"
                />
              </div>

              <div>
                <label htmlFor="id-number" className="label text-black block mb-1.5">
                  ID number
                </label>
                <input
                  id="id-number"
                  type="text"
                  placeholder="2023-2332-I"
                  maxLength={11}
                  required
                  value={idNumber}
                  onChange={(e) => setIdNumber(formatIdInput(e.target.value))}
                  className="w-full border border-neutral-300 bg-white px-3 py-2 body-sm text-black rounded-none focus:outline-none focus:border-black"
                />
              </div>

              <div>
                <label className="label text-black block mb-1.5">Year level</label>
                <Select value={yearLevel} onChange={setYearLevel} options={formYearOptions} />
              </div>

              <div>
                <label htmlFor="section" className="label text-black block mb-1.5">
                  Section
                </label>
                <input
                  id="section"
                  type="text"
                  placeholder="A"
                  required
                  value={section}
                  onChange={(e) => setSection(e.target.value.toUpperCase())}
                  className="w-full border border-neutral-300 bg-white px-3 py-2 body-sm text-black rounded-none focus:outline-none focus:border-black"
                />
              </div>

              {formError && <p className="body-sm text-neutral-700">{formError}</p>}

              <button
                type="submit"
                disabled={submitting}
                className="bg-black text-white px-4 py-2.5 label font-semibold rounded-none inline-flex items-center gap-2 motion-fast hover:bg-neutral-800 disabled:opacity-50"
              >
                <Plus size={16} weight="bold" />
                {submitting ? 'SAVING...' : drawerMode === 'add' ? 'ADD MEMBER' : 'SAVE CHANGES'}
              </button>
            </form>
          </div>
        </div>
      )}

      {positionMember && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md bg-white border border-neutral-300 p-6 rounded-none">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-200">
              <h3 className="heading-4 text-black">Assign position</h3>
              <button
                type="button"
                onClick={() => setPositionMember(null)}
                className="p-1.5 border border-neutral-300 text-black rounded-none hover:border-black motion-fast"
              >
                <X size={14} />
              </button>
            </div>

            <form onSubmit={handleSavePosition} className="mt-4 space-y-4">
              <p className="body-sm text-neutral-600">
                {positionMember.firstName} {positionMember.lastName}
              </p>

              <div>
                <label htmlFor="officer-position" className="label text-black block mb-1.5">
                  Position (leave blank to remove)
                </label>
                <input
                  id="officer-position"
                  type="text"
                  placeholder="President"
                  value={positionValue}
                  onChange={(e) => setPositionValue(e.target.value)}
                  className="w-full border border-neutral-300 bg-white px-3 py-2 body-sm text-black rounded-none focus:outline-none focus:border-black"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPositionMember(null)}
                  className="border border-neutral-300 px-4 py-2 label text-black rounded-none hover:border-black"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={positionSaving}
                  className="bg-black text-white px-4 py-2 label font-semibold rounded-none hover:bg-neutral-800 disabled:opacity-50"
                >
                  {positionSaving ? 'Saving...' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(statusMember)}
        title={statusMember?.isActive ? 'Deactivate member' : 'Activate member'}
        message={
          statusMember
            ? `${statusMember.isActive ? 'Deactivate' : 'Activate'} ${statusMember.firstName} ${statusMember.lastName}?`
            : ''
        }
        confirmLabel={statusMember?.isActive ? 'Deactivate' : 'Activate'}
        loading={statusSaving}
        onConfirm={confirmToggleStatus}
        onCancel={() => setStatusMember(null)}
      />

      {importResult && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg bg-white border border-neutral-300 p-6 rounded-none">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-200">
              <div className="flex items-center gap-2">
                {importResult.success && <CheckCircle size={20} weight="bold" />}
                <h3 className="heading-4 text-black">
                  {importResult.success ? 'Import complete' : 'Import blocked'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setImportResult(null)}
                className="p-1.5 border border-neutral-300 text-black rounded-none hover:border-black motion-fast"
              >
                <X size={14} />
              </button>
            </div>

            {importResult.success ? (
              <p className="body-sm text-neutral-700 mt-4">
                Imported {importResult.importedCount} of {importResult.totalRows} members.
              </p>
            ) : (
              <div className="mt-4">
                <p className="body-sm text-neutral-700 mb-3">
                  Found {importResult.errors?.length} issues across {importResult.totalRows} rows.
                  No records were imported.
                </p>

                <div className="max-h-72 overflow-y-auto border border-neutral-200">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-neutral-100 border-b border-neutral-200">
                        <th className="px-3 py-2 caption font-semibold text-neutral-600">ROW</th>
                        <th className="px-3 py-2 caption font-semibold text-neutral-600">ID</th>
                        <th className="px-3 py-2 caption font-semibold text-neutral-600">ISSUE</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-200">
                      {importResult.errors?.map((err, idx) => (
                        <tr key={idx}>
                          <td className="px-3 py-2 body-sm text-black">{err.row}</td>
                          <td className="px-3 py-2 body-sm text-neutral-700">{err.idNumber}</td>
                          <td className="px-3 py-2 body-sm text-neutral-700">{err.message}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="mt-4 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={downloadErrorReport}
                    className="border border-neutral-300 px-3 py-2 label text-black rounded-none inline-flex items-center gap-1.5 hover:border-black"
                  >
                    <DownloadSimple size={14} />
                    Download error report
                  </button>
                  <button
                    type="button"
                    onClick={() => setImportResult(null)}
                    className="bg-black text-white px-4 py-2 label font-semibold rounded-none hover:bg-neutral-800"
                  >
                    Close
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </OfficerPageShell>
  );
}

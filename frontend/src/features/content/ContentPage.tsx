import { MagnifyingGlass, PencilSimple, Plus, Trash, X } from '@phosphor-icons/react';
import { type FormEvent, useEffect, useState } from 'react';
import { OfficerPageShell } from '../../components/officer/OfficerPageShell';
import { ConfirmModal } from '../../components/ui/ConfirmModal';
import { Select } from '../../components/ui/Select';
import { apiClient } from '../../lib/apiClient';

interface AnnouncementItem {
  announcementId: number;
  title: string;
  body: string;
  postedByName: string | null;
  createdAt: string;
}

interface FacultyItem {
  facultyId: number;
  fullName: string;
  titlePosition: string | null;
  bio: string | null;
}

const dateFilterOptions = [
  { value: 'all', label: 'Any posted date' },
  { value: '7', label: 'Last 7 days' },
  { value: '30', label: 'Last 30 days' },
];

const facultyPositionOptions = [
  { value: 'IT Department Head', label: 'IT Department Head' },
  { value: 'GRID Adviser', label: 'GRID Adviser' },
  { value: 'GRID Assistant Adviser', label: 'GRID Assistant Adviser' },
  { value: 'IT Faculty', label: 'IT Faculty' },
];

const facultyFilterOptions = [{ value: 'all', label: 'All positions' }, ...facultyPositionOptions];

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0].charAt(0)}${parts[parts.length - 1].charAt(0)}`.toUpperCase();
}

export function ContentPage() {
  const [activeTab, setActiveTab] = useState<'announcements' | 'faculty'>('announcements');
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [faculty, setFaculty] = useState<FacultyItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [annSearch, setAnnSearch] = useState('');
  const [annDateFilter, setAnnDateFilter] = useState('all');
  const [facSearch, setFacSearch] = useState('');
  const [facPositionFilter, setFacPositionFilter] = useState('all');

  const [annDrawerMode, setAnnDrawerMode] = useState<'add' | 'edit' | null>(null);
  const [editingAnn, setEditingAnn] = useState<AnnouncementItem | null>(null);
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');
  const [annFormError, setAnnFormError] = useState<string | null>(null);
  const [annSubmitting, setAnnSubmitting] = useState(false);

  const [facDrawerMode, setFacDrawerMode] = useState<'add' | 'edit' | null>(null);
  const [editingFac, setEditingFac] = useState<FacultyItem | null>(null);
  const [fullName, setFullName] = useState('');
  const [titlePosition, setTitlePosition] = useState('IT Faculty');
  const [bio, setBio] = useState('');
  const [facFormError, setFacFormError] = useState<string | null>(null);
  const [facSubmitting, setFacSubmitting] = useState(false);

  const [deletingAnn, setDeletingAnn] = useState<AnnouncementItem | null>(null);
  const [deletingFac, setDeletingFac] = useState<FacultyItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function loadContent() {
    setLoading(true);
    try {
      const [annRes, facRes] = await Promise.all([
        apiClient.get<{ success: boolean; data: AnnouncementItem[] }>(
          '/officer/content/announcements'
        ),
        apiClient.get<{ success: boolean; data: FacultyItem[] }>('/officer/content/faculty'),
      ]);
      setAnnouncements(annRes.data.data);
      setFaculty(facRes.data.data);
      setError(null);
    } catch {
      setError('Unable to load content.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadContent();
  }, []);

  function openAddAnnouncement() {
    setEditingAnn(null);
    setAnnTitle('');
    setAnnBody('');
    setAnnFormError(null);
    setAnnDrawerMode('add');
  }

  function openEditAnnouncement(item: AnnouncementItem) {
    setEditingAnn(item);
    setAnnTitle(item.title);
    setAnnBody(item.body);
    setAnnFormError(null);
    setAnnDrawerMode('edit');
  }

  async function handleSaveAnnouncement(e: FormEvent) {
    e.preventDefault();
    setAnnFormError(null);
    setAnnSubmitting(true);
    try {
      if (annDrawerMode === 'add') {
        await apiClient.post('/officer/content/announcements', { title: annTitle, body: annBody });
      } else if (annDrawerMode === 'edit' && editingAnn) {
        await apiClient.patch(`/officer/content/announcements/${editingAnn.announcementId}`, {
          title: annTitle,
          body: annBody,
        });
      }
      setAnnDrawerMode(null);
      await loadContent();
    } catch {
      setAnnFormError('Unable to save announcement.');
    } finally {
      setAnnSubmitting(false);
    }
  }

  async function confirmDeleteAnnouncement() {
    if (!deletingAnn) return;
    setDeleting(true);
    try {
      await apiClient.delete(`/officer/content/announcements/${deletingAnn.announcementId}`);
      setDeletingAnn(null);
      await loadContent();
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { error?: { message?: string } } } };
      setError(axiosErr.response?.data?.error?.message ?? 'Unable to delete announcement.');
      setDeletingAnn(null);
    } finally {
      setDeleting(false);
    }
  }

  function openAddFaculty() {
    setEditingFac(null);
    setFullName('');
    setTitlePosition('IT Faculty');
    setBio('');
    setFacFormError(null);
    setFacDrawerMode('add');
  }

  function openEditFaculty(item: FacultyItem) {
    setEditingFac(item);
    setFullName(item.fullName);
    setTitlePosition(item.titlePosition ?? 'IT Faculty');
    setBio(item.bio ?? '');
    setFacFormError(null);
    setFacDrawerMode('edit');
  }

  async function handleSaveFaculty(e: FormEvent) {
    e.preventDefault();
    setFacFormError(null);
    setFacSubmitting(true);
    try {
      if (facDrawerMode === 'add') {
        await apiClient.post('/officer/content/faculty', { fullName, titlePosition, bio });
      } else if (facDrawerMode === 'edit' && editingFac) {
        await apiClient.patch(`/officer/content/faculty/${editingFac.facultyId}`, {
          fullName,
          titlePosition,
          bio,
        });
      }
      setFacDrawerMode(null);
      await loadContent();
    } catch {
      setFacFormError('Unable to save faculty member.');
    } finally {
      setFacSubmitting(false);
    }
  }

  async function confirmDeleteFaculty() {
    if (!deletingFac) return;
    setDeleting(true);
    try {
      await apiClient.delete(`/officer/content/faculty/${deletingFac.facultyId}`);
      setDeletingFac(null);
      await loadContent();
    } catch {
      setError('Unable to delete faculty member.');
      setDeletingFac(null);
    } finally {
      setDeleting(false);
    }
  }

  const filteredAnnouncements = announcements.filter((a) => {
    const q = annSearch.toLowerCase();
    const matchesSearch = a.title.toLowerCase().includes(q) || a.body.toLowerCase().includes(q);
    if (!matchesSearch) return false;
    if (annDateFilter === 'all') return true;
    const days = Number(annDateFilter);
    const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
    return new Date(a.createdAt).getTime() >= cutoff;
  });

  const filteredFaculty = faculty.filter((f) => {
    const q = facSearch.toLowerCase();
    const matchesSearch =
      f.fullName.toLowerCase().includes(q) || (f.bio ?? '').toLowerCase().includes(q);
    const matchesPos = facPositionFilter === 'all' || f.titlePosition === facPositionFilter;
    return matchesSearch && matchesPos;
  });

  return (
    <OfficerPageShell
      title="Content"
      description="Prepare announcements and maintain the faculty directory."
    >
      <div className="flex items-center gap-2 mb-6">
        <button
          type="button"
          onClick={() => setActiveTab('announcements')}
          className={`px-4 py-2 label font-semibold rounded-none border motion-fast ${
            activeTab === 'announcements'
              ? 'bg-black text-white border-black'
              : 'bg-white text-neutral-600 border-neutral-300 hover:border-black hover:text-black'
          }`}
        >
          Announcements
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('faculty')}
          className={`px-4 py-2 label font-semibold rounded-none border motion-fast ${
            activeTab === 'faculty'
              ? 'bg-black text-white border-black'
              : 'bg-white text-neutral-600 border-neutral-300 hover:border-black hover:text-black'
          }`}
        >
          Faculty
        </button>
      </div>

      {error && <p className="body-sm text-neutral-700 mb-4">{error}</p>}

      {activeTab === 'announcements' ? (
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
                  placeholder="Search announcements..."
                  value={annSearch}
                  onChange={(e) => setAnnSearch(e.target.value)}
                  className="w-full border border-neutral-300 bg-white pl-9 pr-3 py-2 body-sm text-black rounded-none focus:outline-none focus:border-black"
                />
              </div>

              <Select
                value={annDateFilter}
                onChange={setAnnDateFilter}
                options={dateFilterOptions}
              />
            </div>

            <button
              type="button"
              onClick={openAddAnnouncement}
              className="bg-black text-white px-4 py-2 label font-semibold rounded-none flex items-center gap-2 motion-fast hover:bg-neutral-800"
            >
              <Plus size={16} weight="bold" />
              ADD ANNOUNCEMENT
            </button>
          </div>

          {loading ? (
            <p className="body-sm text-neutral-500">Loading...</p>
          ) : filteredAnnouncements.length === 0 ? (
            <div className="border border-neutral-200 p-8 text-center">
              <p className="body-sm text-neutral-500">No announcements found.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredAnnouncements.map((item) => (
                <div key={item.announcementId} className="border border-neutral-200 p-5 bg-white">
                  <p className="caption text-neutral-500">{formatDate(item.createdAt)}</p>
                  <h3 className="heading-4 text-black mt-1">{item.title}</h3>
                  <p className="body-sm text-neutral-700 mt-1.5 whitespace-pre-line">{item.body}</p>
                  <div className="flex items-center gap-2 mt-4">
                    <button
                      type="button"
                      onClick={() => openEditAnnouncement(item)}
                      className="border border-neutral-300 px-3 py-1.5 label text-black rounded-none inline-flex items-center gap-1.5 motion-fast hover:border-black hover:bg-neutral-100"
                    >
                      <PencilSimple size={14} />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingAnn(item)}
                      className="border border-neutral-300 px-3 py-1.5 label text-black rounded-none inline-flex items-center gap-1.5 motion-fast hover:border-black hover:bg-neutral-100"
                    >
                      <Trash size={14} />
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      ) : (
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
                  placeholder="Search faculty..."
                  value={facSearch}
                  onChange={(e) => setFacSearch(e.target.value)}
                  className="w-full border border-neutral-300 bg-white pl-9 pr-3 py-2 body-sm text-black rounded-none focus:outline-none focus:border-black"
                />
              </div>

              <Select
                value={facPositionFilter}
                onChange={setFacPositionFilter}
                options={facultyFilterOptions}
              />
            </div>

            <button
              type="button"
              onClick={openAddFaculty}
              className="bg-black text-white px-4 py-2 label font-semibold rounded-none flex items-center gap-2 motion-fast hover:bg-neutral-800"
            >
              <Plus size={16} weight="bold" />
              ADD FACULTY
            </button>
          </div>

          {loading ? (
            <p className="body-sm text-neutral-500">Loading...</p>
          ) : filteredFaculty.length === 0 ? (
            <div className="border border-neutral-200 p-8 text-center">
              <p className="body-sm text-neutral-500">No faculty members found.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredFaculty.map((item) => (
                <div
                  key={item.facultyId}
                  className="border border-neutral-200 p-5 bg-white flex flex-col justify-between"
                >
                  <div>
                    <div className="h-10 w-10 border border-neutral-300 flex items-center justify-center label text-black mb-4">
                      {getInitials(item.fullName)}
                    </div>
                    <h3 className="heading-4 text-black">{item.fullName}</h3>
                    <p className="body-sm text-neutral-500 mt-0.5">{item.titlePosition ?? '—'}</p>
                    {item.bio && <p className="body-sm text-neutral-700 mt-3">{item.bio}</p>}
                  </div>

                  <div className="flex items-center gap-2 mt-5 pt-4 border-t border-neutral-200">
                    <button
                      type="button"
                      onClick={() => openEditFaculty(item)}
                      className="border border-neutral-300 px-3 py-1.5 label text-black rounded-none inline-flex items-center gap-1.5 motion-fast hover:border-black hover:bg-neutral-100"
                    >
                      <PencilSimple size={14} />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingFac(item)}
                      className="border border-neutral-300 px-3 py-1.5 label text-black rounded-none inline-flex items-center gap-1.5 motion-fast hover:border-black hover:bg-neutral-100"
                    >
                      <Trash size={14} />
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {annDrawerMode && (
        <div className="fixed inset-0 z-40 flex justify-end bg-black/40">
          <div className="w-full max-w-md bg-white h-full border-l border-neutral-200 p-6 overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-neutral-200">
              <h3 className="heading-4 text-black">
                {annDrawerMode === 'add' ? 'Add announcement' : 'Edit announcement'}
              </h3>
              <button
                type="button"
                onClick={() => setAnnDrawerMode(null)}
                className="p-2 border border-neutral-300 text-black rounded-none hover:border-black motion-fast"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveAnnouncement} className="mt-6 space-y-5">
              <div>
                <label htmlFor="ann-title" className="label text-black block mb-1.5">
                  Title
                </label>
                <input
                  id="ann-title"
                  type="text"
                  required
                  value={annTitle}
                  onChange={(e) => setAnnTitle(e.target.value)}
                  className="w-full border border-neutral-300 bg-white px-3 py-2 body-sm text-black rounded-none focus:outline-none focus:border-black"
                />
              </div>

              <div>
                <label htmlFor="ann-body" className="label text-black block mb-1.5">
                  Body
                </label>
                <textarea
                  id="ann-body"
                  rows={5}
                  required
                  value={annBody}
                  onChange={(e) => setAnnBody(e.target.value)}
                  className="w-full border border-neutral-300 bg-white px-3 py-2 body-sm text-black rounded-none focus:outline-none focus:border-black"
                />
              </div>

              {annFormError && <p className="body-sm text-neutral-700">{annFormError}</p>}

              <button
                type="submit"
                disabled={annSubmitting}
                className="bg-black text-white px-4 py-2.5 label font-semibold rounded-none inline-flex items-center gap-2 motion-fast hover:bg-neutral-800 disabled:opacity-50"
              >
                <Plus size={16} weight="bold" />
                {annSubmitting
                  ? 'SAVING...'
                  : annDrawerMode === 'add'
                    ? 'ADD ANNOUNCEMENT'
                    : 'SAVE CHANGES'}
              </button>
            </form>
          </div>
        </div>
      )}

      {facDrawerMode && (
        <div className="fixed inset-0 z-40 flex justify-end bg-black/40">
          <div className="w-full max-w-md bg-white h-full border-l border-neutral-200 p-6 overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-neutral-200">
              <h3 className="heading-4 text-black">
                {facDrawerMode === 'add' ? 'Add faculty member' : 'Edit faculty member'}
              </h3>
              <button
                type="button"
                onClick={() => setFacDrawerMode(null)}
                className="p-2 border border-neutral-300 text-black rounded-none hover:border-black motion-fast"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveFaculty} className="mt-6 space-y-5">
              <div>
                <label htmlFor="fac-name" className="label text-black block mb-1.5">
                  Full name
                </label>
                <input
                  id="fac-name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full border border-neutral-300 bg-white px-3 py-2 body-sm text-black rounded-none focus:outline-none focus:border-black"
                />
              </div>

              <div>
                <label className="label text-black block mb-1.5">Title or position</label>
                <Select
                  value={titlePosition}
                  onChange={setTitlePosition}
                  options={facultyPositionOptions}
                />
              </div>

              <div>
                <label htmlFor="fac-bio" className="label text-black block mb-1.5">
                  Bio
                </label>
                <textarea
                  id="fac-bio"
                  rows={4}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  className="w-full border border-neutral-300 bg-white px-3 py-2 body-sm text-black rounded-none focus:outline-none focus:border-black"
                />
              </div>

              {facFormError && <p className="body-sm text-neutral-700">{facFormError}</p>}

              <button
                type="submit"
                disabled={facSubmitting}
                className="bg-black text-white px-4 py-2.5 label font-semibold rounded-none inline-flex items-center gap-2 motion-fast hover:bg-neutral-800 disabled:opacity-50"
              >
                <Plus size={16} weight="bold" />
                {facSubmitting
                  ? 'SAVING...'
                  : facDrawerMode === 'add'
                    ? 'ADD FACULTY MEMBER'
                    : 'SAVE CHANGES'}
              </button>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deletingAnn)}
        title="Delete announcement"
        message={deletingAnn ? `Delete "${deletingAnn.title}"?` : ''}
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={confirmDeleteAnnouncement}
        onCancel={() => setDeletingAnn(null)}
      />

      <ConfirmModal
        open={Boolean(deletingFac)}
        title="Delete faculty member"
        message={deletingFac ? `Delete ${deletingFac.fullName} from the directory?` : ''}
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={confirmDeleteFaculty}
        onCancel={() => setDeletingFac(null)}
      />
    </OfficerPageShell>
  );
}

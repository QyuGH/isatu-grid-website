import { Eye, MagnifyingGlass, Plus, UploadSimple, X } from '@phosphor-icons/react';
import { type FormEvent, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { OfficerPageShell } from '../../components/officer/OfficerPageShell';
import { DatePicker } from '../../components/ui/DatePicker';
import { Select } from '../../components/ui/Select';
import { apiClient } from '../../lib/apiClient';

interface EventItem {
  eventId: number;
  title: string;
  description: string | null;
  startDate: string;
  endDate: string;
  location: string | null;
  sessionCount: number;
}

interface AnnouncementOption {
  announcementId: number;
  title: string;
}

function formatDateRange(start: string, end: string): string {
  const fmt = (iso: string) => {
    const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };
  return start === end ? fmt(start) : `${fmt(start)} to ${fmt(end)}`;
}

export function EventsPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [location, setLocation] = useState('');
  const [relatedAnnouncementId, setRelatedAnnouncementId] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function loadEvents() {
    setLoading(true);
    try {
      const [evRes, annRes] = await Promise.all([
        apiClient.get<{ success: boolean; data: EventItem[] }>('/officer/events'),
        apiClient.get<{ success: boolean; data: AnnouncementOption[] }>(
          '/officer/events/announcements'
        ),
      ]);
      setEvents(evRes.data.data);
      setAnnouncements(annRes.data.data);
      setError(null);
    } catch {
      setError('Unable to load events.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadEvents();
  }, []);

  async function handleAddEvent(e: FormEvent) {
    e.preventDefault();
    setFormError(null);

    if (!startDate || !endDate) {
      setFormError('Please select start and end dates.');
      return;
    }

    const formData = new FormData();
    formData.append('title', title);
    formData.append('description', description);
    formData.append('startDate', startDate);
    formData.append('endDate', endDate);
    formData.append('location', location);
    formData.append('relatedAnnouncementId', relatedAnnouncementId);
    if (imageFile) {
      formData.append('image', imageFile);
    }

    setSubmitting(true);
    try {
      await apiClient.post('/officer/events', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setTitle('');
      setDescription('');
      setStartDate('');
      setEndDate('');
      setLocation('');
      setRelatedAnnouncementId('');
      setImageFile(null);
      setDrawerOpen(false);
      await loadEvents();
    } catch {
      setFormError('Unable to create event.');
    } finally {
      setSubmitting(false);
    }
  }

  const announcementOptions = [
    { value: '', label: 'None' },
    ...announcements.map((a) => ({ value: String(a.announcementId), label: a.title })),
  ];

  const filteredEvents = events.filter((ev) => {
    const q = search.toLowerCase();
    return ev.title.toLowerCase().includes(q) || (ev.location ?? '').toLowerCase().includes(q);
  });

  return (
    <OfficerPageShell
      title="Events and Attendance"
      description="Organize events, manage session times, and review attendance."
    >
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <MagnifyingGlass
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400"
          />
          <input
            type="text"
            placeholder="Search events..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full border border-neutral-300 bg-white pl-9 pr-3 py-2 body-sm text-black rounded-none focus:outline-none focus:border-black"
          />
        </div>

        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="bg-black text-white px-4 py-2 label font-semibold rounded-none flex items-center gap-2 motion-fast hover:bg-neutral-800"
        >
          <Plus size={16} weight="bold" />
          ADD EVENT
        </button>
      </div>

      {error && <p className="body-sm text-neutral-700 mb-4">{error}</p>}

      <div className="border border-neutral-200 overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-neutral-100 border-b border-neutral-200">
              <th className="px-4 py-3 caption tracking-wider text-neutral-600 font-semibold">
                TITLE
              </th>
              <th className="px-4 py-3 caption tracking-wider text-neutral-600 font-semibold">
                DATES
              </th>
              <th className="px-4 py-3 caption tracking-wider text-neutral-600 font-semibold">
                LOCATION
              </th>
              <th className="px-4 py-3 caption tracking-wider text-neutral-600 font-semibold">
                ATTENDANCE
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
            ) : filteredEvents.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-6 body-sm text-neutral-500 text-center">
                  No events found.
                </td>
              </tr>
            ) : (
              filteredEvents.map((ev) => (
                <tr key={ev.eventId} className="hover:bg-neutral-50 motion-fast">
                  <td className="px-4 py-3.5 body-sm font-medium text-black">{ev.title}</td>
                  <td className="px-4 py-3.5 body-sm text-neutral-700 whitespace-nowrap">
                    {formatDateRange(ev.startDate, ev.endDate)}
                  </td>
                  <td className="px-4 py-3.5 body-sm text-neutral-700">{ev.location ?? '—'}</td>
                  <td className="px-4 py-3.5 body-sm text-black">{ev.sessionCount}</td>
                  <td className="px-4 py-3.5">
                    <Link
                      to={`/officer/events/${ev.eventId}`}
                      className="border border-neutral-300 px-3 py-1.5 label text-black rounded-none inline-flex items-center gap-1.5 motion-fast hover:border-black hover:bg-neutral-100"
                    >
                      <Eye size={14} />
                      View event
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {drawerOpen && (
        <div className="fixed inset-0 z-40 flex justify-end bg-black/40">
          <div className="w-full max-w-md bg-white h-full border-l border-neutral-200 p-6 overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-neutral-200">
              <h3 className="heading-4 text-black">Add event</h3>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="p-2 border border-neutral-300 text-black rounded-none hover:border-black motion-fast"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleAddEvent} className="mt-6 space-y-5">
              <div>
                <label htmlFor="ev-title" className="label text-black block mb-1.5">
                  Title
                </label>
                <input
                  id="ev-title"
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full border border-neutral-300 bg-white px-3 py-2 body-sm text-black rounded-none focus:outline-none focus:border-black"
                />
              </div>

              <div>
                <label htmlFor="ev-desc" className="label text-black block mb-1.5">
                  Description
                </label>
                <textarea
                  id="ev-desc"
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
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

              <div>
                <label htmlFor="ev-loc" className="label text-black block mb-1.5">
                  Location
                </label>
                <input
                  id="ev-loc"
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full border border-neutral-300 bg-white px-3 py-2 body-sm text-black rounded-none focus:outline-none focus:border-black"
                />
              </div>

              <div>
                <label className="label text-black block mb-1.5">Event image (optional)</label>
                <label className="flex items-center gap-2 border border-dashed border-neutral-300 px-3 py-3 cursor-pointer hover:border-black motion-fast">
                  <UploadSimple size={16} className="text-neutral-600" />
                  <span className="body-sm text-neutral-600 truncate">
                    {imageFile ? imageFile.name : 'Choose image file'}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setImageFile(e.target.files?.[0] ?? null)}
                    className="hidden"
                  />
                </label>
              </div>

              <div>
                <label className="label text-black block mb-1.5">
                  Related announcement (optional)
                </label>
                <Select
                  value={relatedAnnouncementId}
                  onChange={setRelatedAnnouncementId}
                  options={announcementOptions}
                />
              </div>

              {formError && <p className="body-sm text-neutral-700">{formError}</p>}

              <button
                type="submit"
                disabled={submitting}
                className="bg-black text-white px-4 py-2.5 label font-semibold rounded-none inline-flex items-center gap-2 motion-fast hover:bg-neutral-800 disabled:opacity-50"
              >
                <Plus size={16} weight="bold" />
                {submitting ? 'SAVING...' : 'ADD EVENT'}
              </button>
            </form>
          </div>
        </div>
      )}
    </OfficerPageShell>
  );
}

import {
  ArrowLeft,
  Eye,
  MagnifyingGlass,
  PencilSimple,
  Plus,
  QrCode,
  X,
} from '@phosphor-icons/react';
import { type FormEvent, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { OfficerPageShell } from '../../components/officer/OfficerPageShell';
import { DatePicker } from '../../components/ui/DatePicker';
import { Select } from '../../components/ui/Select';
import { TimePicker } from '../../components/ui/TimePicker';
import { apiClient } from '../../lib/apiClient';

interface EventDetail {
  eventId: number;
  title: string;
  description: string | null;
  startDate: string;
  endDate: string;
  location: string | null;
}

interface SessionItem {
  sessionId: number;
  label: string;
  startTime: string;
  endTime: string;
  status: 'upcoming' | 'active' | 'expired';
  attendeeCount: number;
}

const sessionStatusOptions = [
  { value: 'all', label: 'All statuses' },
  { value: 'active', label: 'Active' },
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'expired', label: 'Expired' },
];

function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function formatTimeRange(startIso: string, endIso: string): string {
  const fmt = (iso: string) =>
    new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  return `${fmt(startIso)} to ${fmt(endIso)}`;
}

export function EventDetailPage() {
  const { eventId } = useParams();
  const [event, setEvent] = useState<EventDetail | null>(null);
  const [sessions, setSessions] = useState<SessionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const [sessionDrawerOpen, setSessionDrawerOpen] = useState(false);
  const [editingSession, setEditingSession] = useState<SessionItem | null>(null);
  const [label, setLabel] = useState('');
  const [sessionDate, setSessionDate] = useState('');
  const [startTime, setStartTime] = useState('08:00');
  const [endTime, setEndTime] = useState('09:00');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function loadDetail() {
    setLoading(true);
    try {
      const res = await apiClient.get<{
        success: boolean;
        data: { event: EventDetail; sessions: SessionItem[] };
      }>(`/officer/events/${eventId}`);
      setEvent(res.data.data.event);
      setSessions(res.data.data.sessions);
      setError(null);
    } catch {
      setError('Unable to load event.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDetail();
  }, [eventId]);

  function openAddSession() {
    setEditingSession(null);
    setLabel('');
    setSessionDate(event?.startDate.slice(0, 10) ?? '');
    setStartTime('08:00');
    setEndTime('09:00');
    setFormError(null);
    setSessionDrawerOpen(true);
  }

  function openEditTimes(session: SessionItem) {
    const start = new Date(session.startTime);
    const end = new Date(session.endTime);
    const pad = (n: number) => String(n).padStart(2, '0');
    setEditingSession(session);
    setLabel(session.label);
    setSessionDate(`${start.getFullYear()}-${pad(start.getMonth() + 1)}-${pad(start.getDate())}`);
    setStartTime(`${pad(start.getHours())}:${pad(start.getMinutes())}`);
    setEndTime(`${pad(end.getHours())}:${pad(end.getMinutes())}`);
    setFormError(null);
    setSessionDrawerOpen(true);
  }

  async function handleSaveSession(e: FormEvent) {
    e.preventDefault();
    setFormError(null);

    if (!sessionDate || !startTime || !endTime) {
      setFormError('Please complete all fields.');
      return;
    }

    const startIso = new Date(`${sessionDate}T${startTime}:00`).toISOString();
    const endIso = new Date(`${sessionDate}T${endTime}:00`).toISOString();

    if (new Date(endIso) <= new Date(startIso)) {
      setFormError('End time must be after start time.');
      return;
    }

    setSubmitting(true);
    try {
      if (editingSession) {
        await apiClient.patch(`/officer/events/sessions/${editingSession.sessionId}/times`, {
          startTime: startIso,
          endTime: endIso,
        });
      } else {
        await apiClient.post(`/officer/events/${eventId}/sessions`, {
          label,
          startTime: startIso,
          endTime: endIso,
        });
      }
      setSessionDrawerOpen(false);
      await loadDetail();
    } catch {
      setFormError('Unable to save session.');
    } finally {
      setSubmitting(false);
    }
  }

  const filteredSessions = sessions.filter((s) => {
    const matchesSearch = s.label.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'all' || s.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <OfficerPageShell
      title="Events and Attendance"
      description="Organize events, manage session times, and review attendance."
    >
      <div className="mb-5">
        <Link
          to="/officer/events"
          className="border border-neutral-300 px-3 py-2 label text-black rounded-none inline-flex items-center gap-2 motion-fast hover:border-black"
        >
          <ArrowLeft size={14} />
          All events
        </Link>
      </div>

      {loading ? (
        <p className="body-sm text-neutral-500">Loading...</p>
      ) : error || !event ? (
        <p className="body-sm text-neutral-700">{error ?? 'Event not found.'}</p>
      ) : (
        <>
          <div className="border border-neutral-200 p-6 mb-8">
            <h2 className="heading-3 text-black">{event.title}</h2>
            {event.description && (
              <p className="body-sm text-neutral-600 mt-1">{event.description}</p>
            )}
            <p className="body-sm text-neutral-500 mt-2">
              {formatDate(event.startDate)}
              {event.endDate !== event.startDate ? ` to ${formatDate(event.endDate)}` : ''}
              {event.location ? ` · ${event.location}` : ''}
            </p>
          </div>

          <h3 className="heading-4 text-black mb-4">Sessions</h3>

          <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <div className="flex flex-wrap items-center gap-3 flex-1">
              <div className="relative flex-1 min-w-[220px] max-w-md">
                <MagnifyingGlass
                  size={16}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400"
                />
                <input
                  type="text"
                  placeholder="Search attendance..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full border border-neutral-300 bg-white pl-9 pr-3 py-2 body-sm text-black rounded-none focus:outline-none focus:border-black"
                />
              </div>

              <Select
                value={statusFilter}
                onChange={setStatusFilter}
                options={sessionStatusOptions}
              />
            </div>

            <button
              type="button"
              onClick={openAddSession}
              className="bg-black text-white px-4 py-2 label font-semibold rounded-none flex items-center gap-2 motion-fast hover:bg-neutral-800"
            >
              <Plus size={16} weight="bold" />
              ADD ATTENDANCE
            </button>
          </div>

          <div className="border border-neutral-200 overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-neutral-100 border-b border-neutral-200">
                  <th className="px-4 py-3 caption tracking-wider text-neutral-600 font-semibold">
                    SESSION
                  </th>
                  <th className="px-4 py-3 caption tracking-wider text-neutral-600 font-semibold">
                    DATE
                  </th>
                  <th className="px-4 py-3 caption tracking-wider text-neutral-600 font-semibold">
                    TIME
                  </th>
                  <th className="px-4 py-3 caption tracking-wider text-neutral-600 font-semibold">
                    STATUS
                  </th>
                  <th className="px-4 py-3 caption tracking-wider text-neutral-600 font-semibold">
                    ATTENDEES
                  </th>
                  <th className="px-4 py-3 caption tracking-wider text-neutral-600 font-semibold">
                    ACTIONS
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200">
                {filteredSessions.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-6 body-sm text-neutral-500 text-center">
                      No sessions found.
                    </td>
                  </tr>
                ) : (
                  filteredSessions.map((session) => (
                    <tr key={session.sessionId} className="hover:bg-neutral-50 motion-fast">
                      <td className="px-4 py-3.5 body-sm font-medium text-black">
                        {session.label}
                      </td>
                      <td className="px-4 py-3.5 body-sm text-neutral-700 whitespace-nowrap">
                        {formatDate(session.startTime)}
                      </td>
                      <td className="px-4 py-3.5 body-sm text-neutral-700 whitespace-nowrap">
                        {formatTimeRange(session.startTime, session.endTime)}
                      </td>
                      <td className="px-4 py-3.5">
                        {session.status === 'active' ? (
                          <span className="inline-block bg-black text-white px-2.5 py-1 caption font-semibold rounded-none">
                            ACTIVE
                          </span>
                        ) : session.status === 'upcoming' ? (
                          <span className="inline-block border border-neutral-400 text-black px-2.5 py-1 caption font-semibold rounded-none">
                            UPCOMING
                          </span>
                        ) : (
                          <span className="inline-block border border-dashed border-neutral-300 text-neutral-500 px-2.5 py-1 caption rounded-none">
                            EXPIRED
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 body-sm text-black">{session.attendeeCount}</td>
                      <td className="px-4 py-3.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEditTimes(session)}
                            className="border border-neutral-300 px-2.5 py-1.5 label text-black rounded-none inline-flex items-center gap-1.5 motion-fast hover:border-black hover:bg-neutral-100"
                          >
                            <PencilSimple size={14} />
                            Edit times
                          </button>

                          <Link
                            to={`/officer/events/${eventId}/sessions/${session.sessionId}/attendees`}
                            className="border border-neutral-300 px-2.5 py-1.5 label text-black rounded-none inline-flex items-center gap-1.5 motion-fast hover:border-black hover:bg-neutral-100"
                          >
                            <Eye size={14} />
                            View attendees
                          </Link>

                          {session.status === 'active' && (
                            <Link
                              to={`/officer/events/${eventId}/sessions/${session.sessionId}/scan`}
                              className="bg-black text-white px-2.5 py-1.5 label font-semibold rounded-none inline-flex items-center gap-1.5 motion-fast hover:bg-neutral-800"
                            >
                              <QrCode size={14} />
                              Open Scan
                            </Link>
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

      {sessionDrawerOpen && (
        <div className="fixed inset-0 z-40 flex justify-end bg-black/40">
          <div className="w-full max-w-md bg-white h-full border-l border-neutral-200 p-6 overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-neutral-200">
              <h3 className="heading-4 text-black">
                {editingSession ? 'Edit session times' : 'Add attendance'}
              </h3>
              <button
                type="button"
                onClick={() => setSessionDrawerOpen(false)}
                className="p-2 border border-neutral-300 text-black rounded-none hover:border-black motion-fast"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveSession} className="mt-6 space-y-5">
              {!editingSession && (
                <div>
                  <label htmlFor="session-label" className="label text-black block mb-1.5">
                    Attendance name
                  </label>
                  <input
                    id="session-label"
                    type="text"
                    required
                    value={label}
                    onChange={(e) => setLabel(e.target.value)}
                    className="w-full border border-neutral-300 bg-white px-3 py-2 body-sm text-black rounded-none focus:outline-none focus:border-black"
                  />
                </div>
              )}

              <div>
                <label className="label text-black block mb-1.5">Date</label>
                <DatePicker value={sessionDate} onChange={setSessionDate} />
              </div>

              <div>
                <label className="label text-black block mb-1.5">Start time</label>
                <TimePicker value={startTime} onChange={setStartTime} />
              </div>

              <div>
                <label className="label text-black block mb-1.5">End time</label>
                <TimePicker value={endTime} onChange={setEndTime} />
              </div>

              {formError && <p className="body-sm text-neutral-700">{formError}</p>}

              <button
                type="submit"
                disabled={submitting}
                className="bg-black text-white px-4 py-2.5 label font-semibold rounded-none inline-flex items-center gap-2 motion-fast hover:bg-neutral-800 disabled:opacity-50"
              >
                <Plus size={16} weight="bold" />
                {submitting ? 'SAVING...' : editingSession ? 'SAVE TIMES' : 'ADD ATTENDANCE'}
              </button>
            </form>
          </div>
        </div>
      )}
    </OfficerPageShell>
  );
}

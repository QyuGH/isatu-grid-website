import { ArrowLeft, MagnifyingGlass } from '@phosphor-icons/react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { OfficerPageShell } from '../../components/officer/OfficerPageShell';
import { apiClient } from '../../lib/apiClient';

interface AttendeeItem {
  attendanceId: number;
  firstName: string;
  lastName: string;
  idNumber: string;
  yearLevel: number | null;
  section: string | null;
  scannedAt: string;
  scannedByName: string | null;
}

function formatYearSection(yearLevel: number | null, section: string | null): string {
  if (!yearLevel && !section) return '—';
  return `${yearLevel ?? ''}${section ?? ''}`;
}

export function SessionAttendeesPage() {
  const { eventId, sessionId } = useParams();
  const [eventTitle, setEventTitle] = useState('');
  const [sessionLabel, setSessionLabel] = useState('');
  const [attendees, setAttendees] = useState<AttendeeItem[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiClient
      .get<{
        success: boolean;
        data: {
          eventTitle: string;
          session: { label: string };
          attendees: AttendeeItem[];
        };
      }>(`/officer/events/sessions/${sessionId}/attendees`)
      .then((res) => {
        setEventTitle(res.data.data.eventTitle);
        setSessionLabel(res.data.data.session.label);
        setAttendees(res.data.data.attendees);
      })
      .catch(() => setError('Unable to load attendees.'))
      .finally(() => setLoading(false));
  }, [sessionId]);

  const filtered = attendees.filter((a) => {
    const q = search.toLowerCase();
    return (
      a.firstName.toLowerCase().includes(q) ||
      a.lastName.toLowerCase().includes(q) ||
      a.idNumber.toLowerCase().includes(q)
    );
  });

  return (
    <OfficerPageShell
      title={sessionLabel || 'Attendees'}
      description={eventTitle ? `${eventTitle} · Session attendance` : 'Session attendance'}
    >
      <div className="mb-6">
        <Link
          to={`/officer/events/${eventId}`}
          className="border border-neutral-300 px-3 py-2 label text-black rounded-none inline-flex items-center gap-2 motion-fast hover:border-black"
        >
          <ArrowLeft size={14} />
          Back to event
        </Link>
      </div>

      <div className="relative max-w-md mb-6">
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

      {error && <p className="body-sm text-neutral-700 mb-4">{error}</p>}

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
                SCANNED AT
              </th>
              <th className="px-4 py-3 caption tracking-wider text-neutral-600 font-semibold">
                SCANNED BY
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
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-6 body-sm text-neutral-500 text-center">
                  No attendees recorded.
                </td>
              </tr>
            ) : (
              filtered.map((a) => (
                <tr key={a.attendanceId} className="hover:bg-neutral-50 motion-fast">
                  <td className="px-4 py-3.5 body-sm font-medium text-black">
                    {a.firstName} {a.lastName}
                  </td>
                  <td className="px-4 py-3.5 body-sm text-neutral-700">{a.idNumber}</td>
                  <td className="px-4 py-3.5 body-sm text-neutral-700">
                    {formatYearSection(a.yearLevel, a.section)}
                  </td>
                  <td className="px-4 py-3.5 body-sm text-neutral-700">
                    {new Date(a.scannedAt).toLocaleTimeString('en-US', {
                      hour: 'numeric',
                      minute: '2-digit',
                    })}
                  </td>
                  <td className="px-4 py-3.5 body-sm text-neutral-700">{a.scannedByName ?? '—'}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </OfficerPageShell>
  );
}

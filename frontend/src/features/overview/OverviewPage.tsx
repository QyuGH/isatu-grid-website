import { ArrowRight, QrCode } from '@phosphor-icons/react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { OfficerPageShell } from '../../components/officer/OfficerPageShell';
import { useAuth } from '../../context/AuthContext';
import { apiClient } from '../../lib/apiClient';

interface OverviewData {
  stats: {
    totalCollected: number;
    approvedExpensesTotal: number;
    pendingExpensesCount: number;
    activeSessionsCount: number;
    activePenaltiesCount: number;
    activeMembersCount: number;
  };
  sessions: {
    sessionId: number;
    eventId: number;
    eventTitle: string;
    label: string;
    startTime: string;
    endTime: string;
    status: 'active' | 'upcoming';
  }[];
  pendingExpenses: {
    expenseId: number;
    description: string;
    amount: number;
    dateIncurred: string;
    enteredByName: string | null;
  }[];
  recentPayments: {
    paymentId: number;
    studentName: string;
    feeName: string;
    amount: number;
    datePaid: string;
  }[];
}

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

function formatTimeRange(startIso: string, endIso: string): string {
  const fmt = (iso: string) =>
    new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  return `${fmt(startIso)} to ${fmt(endIso)}`;
}

export function OverviewPage() {
  const { user } = useAuth();
  const [data, setData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiClient
      .get<{ success: boolean; data: OverviewData }>('/officer/overview')
      .then((res) => setData(res.data.data))
      .catch(() => setError('Unable to load overview.'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <OfficerPageShell
      title={user ? `Welcome, ${user.firstName}.` : 'Overview'}
      description="Active term financial standing and items needing attention."
    >
      {loading ? (
        <p className="body-sm text-neutral-500">Loading...</p>
      ) : error || !data ? (
        <p className="body-sm text-neutral-700">{error ?? 'Unable to load overview.'}</p>
      ) : (
        <div className="space-y-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Link
              to="/officer/fees"
              className="border border-neutral-200 p-5 bg-white hover:border-black motion-fast"
            >
              <p className="caption text-neutral-500 uppercase">Total collected</p>
              <p className="heading-3 text-black mt-2">{formatMoney(data.stats.totalCollected)}</p>
              <p className="caption text-neutral-500 mt-1">Active term payments</p>
            </Link>

            <Link
              to="/officer/expenses"
              className="border border-neutral-200 p-5 bg-white hover:border-black motion-fast"
            >
              <p className="caption text-neutral-500 uppercase">Approved expenses</p>
              <p className="heading-3 text-black mt-2">
                {formatMoney(data.stats.approvedExpensesTotal)}
              </p>
              <p className="caption text-neutral-500 mt-1">
                {data.stats.pendingExpensesCount} pending approval
              </p>
            </Link>

            <Link
              to="/officer/events"
              className="border border-neutral-200 p-5 bg-white hover:border-black motion-fast"
            >
              <p className="caption text-neutral-500 uppercase">Active sessions</p>
              <p className="heading-3 text-black mt-2">{data.stats.activeSessionsCount}</p>
              <p className="caption text-neutral-500 mt-1">Open for scanning now</p>
            </Link>

            <Link
              to="/officer/penalties"
              className="border border-neutral-200 p-5 bg-white hover:border-black motion-fast"
            >
              <p className="caption text-neutral-500 uppercase">Active penalties</p>
              <p className="heading-3 text-black mt-2">{data.stats.activePenaltiesCount}</p>
              <p className="caption text-neutral-500 mt-1">
                {data.stats.activeMembersCount} active members
              </p>
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="border border-neutral-200 p-5 bg-white">
              <div className="flex items-center justify-between mb-4">
                <h2 className="heading-4 text-black">Active & upcoming sessions</h2>
                <Link
                  to="/officer/events"
                  className="label text-black inline-flex items-center gap-1 hover:text-neutral-600"
                >
                  View events
                  <ArrowRight size={14} />
                </Link>
              </div>

              {data.sessions.length === 0 ? (
                <p className="body-sm text-neutral-500">No active or upcoming sessions.</p>
              ) : (
                <div className="divide-y divide-neutral-200">
                  {data.sessions.map((s) => (
                    <div key={s.sessionId} className="py-3 flex items-center justify-between gap-3">
                      <div>
                        <p className="body-sm font-medium text-black">
                          {s.eventTitle} · {s.label}
                        </p>
                        <p className="caption text-neutral-500">
                          {formatDate(s.startTime)} · {formatTimeRange(s.startTime, s.endTime)}
                        </p>
                      </div>

                      {s.status === 'active' ? (
                        <Link
                          to={`/officer/events/${s.eventId}/sessions/${s.sessionId}/scan`}
                          className="bg-black text-white px-3 py-1.5 label font-semibold rounded-none inline-flex items-center gap-1.5 shrink-0 hover:bg-neutral-800"
                        >
                          <QrCode size={14} />
                          Open Scan
                        </Link>
                      ) : (
                        <span className="border border-neutral-300 px-2.5 py-1 caption text-neutral-600 uppercase shrink-0">
                          Upcoming
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="border border-neutral-200 p-5 bg-white">
              <div className="flex items-center justify-between mb-4">
                <h2 className="heading-4 text-black">Pending expenses</h2>
                <Link
                  to="/officer/expenses"
                  className="label text-black inline-flex items-center gap-1 hover:text-neutral-600"
                >
                  Review expenses
                  <ArrowRight size={14} />
                </Link>
              </div>

              {data.pendingExpenses.length === 0 ? (
                <p className="body-sm text-neutral-500">No pending expenses.</p>
              ) : (
                <div className="divide-y divide-neutral-200">
                  {data.pendingExpenses.map((e) => (
                    <div key={e.expenseId} className="py-3 flex items-center justify-between gap-3">
                      <div>
                        <p className="body-sm font-medium text-black">{e.description}</p>
                        <p className="caption text-neutral-500">
                          {formatDate(e.dateIncurred)} · {e.enteredByName ?? 'Officer'}
                        </p>
                      </div>
                      <span className="body-sm font-semibold text-black whitespace-nowrap">
                        {formatMoney(e.amount)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="border border-neutral-200 p-5 bg-white">
            <div className="flex items-center justify-between mb-4">
              <h2 className="heading-4 text-black">Recent payments</h2>
              <Link
                to="/officer/fees"
                className="label text-black inline-flex items-center gap-1 hover:text-neutral-600"
              >
                View fees
                <ArrowRight size={14} />
              </Link>
            </div>

            {data.recentPayments.length === 0 ? (
              <p className="body-sm text-neutral-500">No payments recorded yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-neutral-200">
                      <th className="py-2 pr-4 caption font-semibold text-neutral-500">STUDENT</th>
                      <th className="py-2 pr-4 caption font-semibold text-neutral-500">FEE</th>
                      <th className="py-2 pr-4 caption font-semibold text-neutral-500">DATE</th>
                      <th className="py-2 caption font-semibold text-neutral-500 text-right">
                        AMOUNT
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-200">
                    {data.recentPayments.map((p) => (
                      <tr key={p.paymentId}>
                        <td className="py-3 pr-4 body-sm font-medium text-black">
                          {p.studentName}
                        </td>
                        <td className="py-3 pr-4 body-sm text-neutral-700">{p.feeName}</td>
                        <td className="py-3 pr-4 body-sm text-neutral-700">
                          {formatDate(p.datePaid)}
                        </td>
                        <td className="py-3 body-sm font-semibold text-black text-right">
                          {formatMoney(p.amount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </OfficerPageShell>
  );
}

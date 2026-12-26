import { findOverviewData } from './overview.model.js';

export async function getOverview() {
  const data = await findOverviewData();
  const now = Date.now();

  return {
    stats: {
      totalCollected: Number(data.stats.total_collected),
      approvedExpensesTotal: Number(data.stats.approved_expenses_total),
      pendingExpensesCount: Number(data.stats.pending_expenses_count),
      activeSessionsCount: Number(data.stats.active_sessions_count),
      activePenaltiesCount: Number(data.stats.active_penalties_count),
      activeMembersCount: Number(data.stats.active_members_count),
    },
    sessions: data.sessions.map((s) => {
      const start = new Date(s.start_time).getTime();
      const end = new Date(s.end_time).getTime();
      const status = now >= start && now <= end ? 'active' : 'upcoming';
      return {
        sessionId: Number(s.session_id),
        eventId: Number(s.event_id),
        eventTitle: s.event_title,
        label: s.label,
        startTime: s.start_time,
        endTime: s.end_time,
        status,
      };
    }),
    pendingExpenses: data.pendingExpenses.map((e) => ({
      expenseId: Number(e.expense_id),
      description: e.description,
      amount: Number(e.amount),
      dateIncurred: e.date_incurred,
      enteredByName: e.entered_by_name,
    })),
    recentPayments: data.recentPayments.map((p) => ({
      paymentId: Number(p.payment_id),
      studentName: p.student_name,
      feeName: p.fee_name,
      amount: Number(p.amount),
      datePaid: p.date_paid,
    })),
  };
}

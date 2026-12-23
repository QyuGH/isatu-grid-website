import { createBrowserRouter, Navigate } from 'react-router-dom';
import { OfficerLayout } from './components/officer/OfficerLayout';
import { LoginPage } from './features/auth/LoginPage';
import { EventDetailPage } from './features/events/EventDetailPage';
import { EventsPage } from './features/events/EventsPage';
import { SessionAttendeesPage } from './features/events/SessionAttendeesPage';
import { SessionScanPage } from './features/events/SessionScanPage';
import { ExpensesAndReportsPage } from './features/expenses/ExpensesAndReportsPage';
import { FeesAndPaymentsPage } from './features/fees/FeesAndPaymentsPage';
import { MembersPage } from './features/members/MembersPage';
import { OfficerPlaceholderPage } from './features/officer/OfficerPlaceholderPage';
import { ReportDetailPage } from './features/reports/ReportDetailPage';
import { StudentPage } from './features/student/StudentPage';
import { SettingsPage } from './features/terms/SettingsPage';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <Navigate to="/login" replace />,
  },
  {
    path: '/login',
    element: <LoginPage />,
  },
  {
    path: '/student',
    element: <StudentPage />,
  },
  {
    path: '/officer',
    element: <OfficerLayout />,
    children: [
      {
        index: true,
        element: (
          <OfficerPlaceholderPage
            title="Overview"
            description="Active term summary and recent activity."
          />
        ),
      },
      {
        path: 'members',
        element: <MembersPage />,
      },
      {
        path: 'expenses',
        element: <ExpensesAndReportsPage />,
      },
      {
        path: 'expenses/reports/:reportId',
        element: <ReportDetailPage />,
      },
      {
        path: 'fees',
        element: <FeesAndPaymentsPage />,
      },
      {
        path: 'events',
        element: <EventsPage />,
      },
      {
        path: 'events/:eventId',
        element: <EventDetailPage />,
      },
      {
        path: 'events/:eventId/sessions/:sessionId/attendees',
        element: <SessionAttendeesPage />,
      },
      {
        path: 'events/:eventId/sessions/:sessionId/scan',
        element: <SessionScanPage />,
      },
      {
        path: 'penalties',
        element: (
          <OfficerPlaceholderPage
            title="Penalties"
            description="Issue and resolve student penalties."
          />
        ),
      },
      {
        path: 'content',
        element: (
          <OfficerPlaceholderPage
            title="Content"
            description="Manage announcements and faculty profiles."
          />
        ),
      },
      {
        path: 'settings',
        element: <SettingsPage />,
      },
    ],
  },
]);

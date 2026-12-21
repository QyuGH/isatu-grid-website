import { createBrowserRouter, Navigate } from 'react-router-dom';
import { OfficerLayout } from './components/officer/OfficerLayout';
import { LoginPage } from './features/auth/LoginPage';
import { OfficerPlaceholderPage } from './features/officer/OfficerPlaceholderPage';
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
        element: (
          <OfficerPlaceholderPage
            title="Members"
            description="Manage the student roster and officer assignments for the active term."
          />
        ),
      },
      {
        path: 'expenses',
        element: (
          <OfficerPlaceholderPage
            title="Expenses and Reports"
            description="Review expenses, check receipts, and prepare liquidation reports."
          />
        ),
      },
      {
        path: 'fees',
        element: (
          <OfficerPlaceholderPage
            title="Fees and Payments"
            description="Manage term fees and record student payments."
          />
        ),
      },
      {
        path: 'events',
        element: (
          <OfficerPlaceholderPage
            title="Events and Attendance"
            description="Create events and manage attendance sessions."
          />
        ),
      },
      {
        path: 'scan',
        element: (
          <OfficerPlaceholderPage
            title="Scan"
            description="Scan student QR codes for active attendance sessions."
          />
        ),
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

import { createBrowserRouter, Navigate } from 'react-router-dom';
import { LoginPage } from './features/auth/LoginPage';
import { OfficerPage } from './features/officer/OfficerPage';
import { StudentPage } from './features/student/StudentPage';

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
    element: <OfficerPage />,
  },
]);

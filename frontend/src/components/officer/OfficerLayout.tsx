import {
  ArrowSquareOut,
  Article,
  CalendarBlank,
  CreditCard,
  QrCode,
  Receipt,
  SlidersHorizontal,
  SquaresFour,
  Users,
  Warning,
} from '@phosphor-icons/react';
import { useEffect, useState } from 'react';
import { Link, Navigate, NavLink, Outlet } from 'react-router-dom';
import whiteLogo from '../../assets/logo/GRID Logo v2_White.svg';
import { useAuth } from '../../context/AuthContext';
import { apiClient } from '../../lib/apiClient';

const workspaceLinks = [
  { to: '/officer', label: 'Overview', icon: SquaresFour, end: true },
  { to: '/officer/members', label: 'Members', icon: Users },
  { to: '/officer/expenses', label: 'Expenses and Reports', icon: Receipt },
  { to: '/officer/fees', label: 'Fees and Payments', icon: CreditCard },
  { to: '/officer/events', label: 'Events and Attendance', icon: CalendarBlank },
  { to: '/officer/scan', label: 'Scan', icon: QrCode },
  { to: '/officer/penalties', label: 'Penalties', icon: Warning },
  { to: '/officer/content', label: 'Content', icon: Article },
];

export function OfficerLayout() {
  const { user, officerVerified, isLoading } = useAuth();
  const [activeTermName, setActiveTermName] = useState('—');

  useEffect(() => {
    function fetchActiveTerm() {
      apiClient
        .get<{ success: boolean; data: { name: string; isActive: boolean }[] }>('/officer/terms')
        .then((res) => {
          const active = res.data.data.find((t) => t.isActive);
          setActiveTermName(active ? active.name : '—');
        })
        .catch(() => {
          setActiveTermName('—');
        });
    }

    if (user?.isOfficer && officerVerified) {
      fetchActiveTerm();
      window.addEventListener('active-term-updated', fetchActiveTerm);
      return () => window.removeEventListener('active-term-updated', fetchActiveTerm);
    }
  }, [user, officerVerified]);

  if (isLoading) {
    return (
      <main className="min-h-screen bg-neutral-950 text-neutral-400 flex items-center justify-center">
        <p className="body-sm">Loading...</p>
      </main>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!user.isOfficer || !officerVerified) {
    return <Navigate to="/student" replace />;
  }

  const initials = `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`.toUpperCase();

  return (
    <div className="min-h-screen flex bg-white text-black">
      <aside className="w-64 shrink-0 bg-neutral-950 text-white border-r border-neutral-800 flex flex-col justify-between bg-[linear-gradient(to_right,rgba(255,255,255,0.04)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.04)_1px,transparent_1px)] bg-[size:24px_24px]">
        <div>
          <div className="px-6 py-6 border-b border-neutral-800">
            <img src={whiteLogo} alt="ISATU GRID" className="h-7 w-auto" />
            <p className="caption tracking-widest text-neutral-400 mt-2">OFFICER PANEL</p>
          </div>

          <div className="px-3 py-5">
            <p className="px-3 mb-2 caption tracking-widest text-neutral-500">WORKSPACE</p>
            <nav className="space-y-1">
              {workspaceLinks.map(({ to, label, icon: Icon, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-2.5 body-sm rounded-none motion-fast ${
                      isActive
                        ? 'bg-white text-black font-semibold'
                        : 'text-neutral-400 hover:text-white hover:bg-neutral-900'
                    }`
                  }
                >
                  <Icon size={18} />
                  <span>{label}</span>
                </NavLink>
              ))}
            </nav>
          </div>
        </div>

        <div className="px-3 py-4 border-t border-neutral-800 space-y-1">
          <NavLink
            to="/officer/settings"
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 body-sm rounded-none motion-fast ${
                isActive
                  ? 'bg-white text-black font-semibold'
                  : 'text-neutral-400 hover:text-white hover:bg-neutral-900'
              }`
            }
          >
            <SlidersHorizontal size={18} />
            <span>Settings</span>
          </NavLink>

          <Link
            to="/student"
            className="flex items-center gap-3 px-3 py-2.5 body-sm rounded-none text-neutral-400 motion-fast hover:text-white hover:bg-neutral-900"
          >
            <ArrowSquareOut size={18} />
            <span>Student Panel</span>
          </Link>
        </div>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 px-8 border-b border-neutral-200 bg-white flex items-center justify-between">
          <div>
            <p className="caption tracking-widest text-neutral-500">ACTIVE TERM</p>
            <p className="body-sm font-medium text-black">{activeTermName}</p>
          </div>

          <div className="flex items-center gap-4">
            <Link
              to="/student"
              className="body-sm text-neutral-700 hover:text-black motion-fast flex items-center gap-1"
            >
              My Dashboard
              <ArrowSquareOut size={14} />
            </Link>
            <div className="h-9 w-9 border border-neutral-300 flex items-center justify-center label text-black rounded-none">
              {initials}
            </div>
          </div>
        </header>

        <div className="flex-1 flex flex-col">
          <Outlet />
        </div>
      </div>
    </div>
  );
}

import { ArrowLeft } from '@phosphor-icons/react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export function OfficerPage() {
  const { user, officerVerified, isLoading } = useAuth();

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

  return (
    <main className="min-h-screen bg-neutral-950 text-white p-8">
      <div className="max-w-2xl mx-auto border border-neutral-800 bg-neutral-900 p-6 rounded-none">
        <div className="flex items-center justify-between">
          <h1 className="heading-3 text-white">Officer Panel</h1>
          <Link
            to="/student"
            className="border border-neutral-700 px-3 py-2 label text-neutral-300 rounded-none flex items-center gap-2 motion-fast hover:border-white hover:text-white"
          >
            <ArrowLeft size={16} />
            Back
          </Link>
        </div>
      </div>
    </main>
  );
}

import { LockKey, SignOut } from '@phosphor-icons/react';
import { type FormEvent, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export function StudentPage() {
  const { user, isLoading, verifyOfficer, logout } = useAuth();
  const navigate = useNavigate();
  const [showPrompt, setShowPrompt] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);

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

  async function handleVerify(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setVerifying(true);

    try {
      await verifyOfficer(password);
      navigate('/officer');
    } catch {
      setError('Incorrect password.');
    } finally {
      setVerifying(false);
    }
  }

  return (
    <main className="min-h-screen bg-neutral-950 text-white p-8">
      <div className="max-w-2xl mx-auto border border-neutral-800 bg-neutral-900 p-6 rounded-none">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="heading-3 text-white">
              {user.firstName} {user.lastName}
            </h1>
            <p className="body-sm text-neutral-400">{user.email}</p>
          </div>

          <button
            type="button"
            onClick={logout}
            className="border border-neutral-700 px-3 py-2 label text-neutral-300 rounded-none flex items-center gap-2 motion-fast hover:border-white hover:text-white"
          >
            <SignOut size={16} />
            Sign out
          </button>
        </div>

        {user.isOfficer && (
          <div className="mt-6 pt-6 border-t border-neutral-800">
            {!showPrompt ? (
              <button
                type="button"
                onClick={() => setShowPrompt(true)}
                className="bg-white text-black px-4 py-2 label font-semibold rounded-none flex items-center gap-2 motion-fast hover:bg-neutral-200"
              >
                <LockKey size={16} weight="bold" />
                Officer Panel
              </button>
            ) : (
              <form onSubmit={handleVerify} className="space-y-3 max-w-xs">
                <label htmlFor="officer-password" className="label text-neutral-300 block">
                  Re-enter password
                </label>
                <input
                  id="officer-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full border border-neutral-700 bg-neutral-950 px-3 py-2 text-white body-sm rounded-none focus:outline-none focus:border-white"
                />
                {error && <p className="body-sm text-neutral-300">{error}</p>}
                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={verifying}
                    className="bg-white text-black px-4 py-2 label font-semibold rounded-none motion-fast hover:bg-neutral-200 disabled:opacity-50"
                  >
                    {verifying ? 'Checking...' : 'Continue'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowPrompt(false);
                      setPassword('');
                      setError(null);
                    }}
                    className="border border-neutral-700 px-4 py-2 label text-neutral-300 rounded-none motion-fast hover:text-white"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </div>
    </main>
  );
}

import { GridFour, SignIn } from '@phosphor-icons/react';
import { type FormEvent, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export function LoginPage() {
  const { user, isLoading, login } = useAuth();
  const navigate = useNavigate();
  const [idNumber, setIdNumber] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (isLoading) {
    return (
      <main className="min-h-screen bg-neutral-950 text-neutral-400 flex items-center justify-center">
        <p className="body-sm">Loading...</p>
      </main>
    );
  }

  if (user) {
    return <Navigate to="/student" replace />;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      await login(idNumber, password);
      navigate('/student', { replace: true });
    } catch {
      setError('Invalid ID number or password.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen bg-neutral-950 text-white flex items-center justify-center p-6">
      <div className="w-full max-w-sm border border-neutral-800 bg-neutral-900 p-8 rounded-none">
        <div className="flex items-center gap-3 mb-6">
          <GridFour size={28} weight="bold" className="text-white" />
          <h1 className="heading-3 text-white">ISATU GRID</h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="idNumber" className="label text-neutral-300 block mb-1">
              ID Number
            </label>
            <input
              id="idNumber"
              type="text"
              required
              value={idNumber}
              onChange={(e) => setIdNumber(e.target.value)}
              className="w-full border border-neutral-700 bg-neutral-950 px-3 py-2 text-white body-sm rounded-none focus:outline-none focus:border-white"
            />
          </div>

          <div>
            <label htmlFor="password" className="label text-neutral-300 block mb-1">
              Password
            </label>
            <input
              id="password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full border border-neutral-700 bg-neutral-950 px-3 py-2 text-white body-sm rounded-none focus:outline-none focus:border-white"
            />
          </div>

          {error && <p className="body-sm text-neutral-300">{error}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-white text-black py-2.5 px-4 label font-semibold rounded-none flex items-center justify-center gap-2 motion-fast hover:bg-neutral-200 disabled:opacity-50"
          >
            <SignIn size={16} weight="bold" />
            {submitting ? 'Signing in...' : 'Sign in'}
          </button>
        </form>
      </div>
    </main>
  );
}

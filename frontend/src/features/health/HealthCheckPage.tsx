import { useEffect, useState } from 'react';
import { apiClient } from '../../lib/apiClient';

interface HealthData {
  status: string;
  database: string;
}

export function HealthCheckPage() {
  const [health, setHealth] = useState<HealthData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiClient
      .get<{ success: boolean; data: HealthData }>('/health')
      .then((res) => setHealth(res.data.data))
      .catch(() => setError('Unable to reach backend'));
  }, []);

  return (
    <main className="min-h-screen bg-neutral-950 text-white flex items-center justify-center p-6">
      <div className="w-full max-w-md rounded-lg border border-neutral-800 bg-neutral-900 p-6">
        <h1 className="text-lg font-semibold text-white">System Health Check</h1>
        <p className="mt-1 text-sm text-neutral-400">Backend and database connectivity</p>

        <div className="mt-4 rounded border border-neutral-800 bg-black p-4 text-sm">
          {error ? (
            <p className="text-neutral-300">{error}</p>
          ) : health ? (
            <div className="space-y-1">
              <p>
                Status: <span className="font-medium text-white">{health.status}</span>
              </p>
              <p>
                Database: <span className="font-medium text-white">{health.database}</span>
              </p>
            </div>
          ) : (
            <p className="text-neutral-400">Checking...</p>
          )}
        </div>
      </div>
    </main>
  );
}

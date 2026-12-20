import { createContext, type ReactNode, useContext, useEffect, useState } from 'react';
import { apiClient } from '../lib/apiClient';

export interface AuthUser {
  userId: number;
  email: string;
  firstName: string;
  lastName: string;
  isOfficer: boolean;
}

interface AuthContextValue {
  user: AuthUser | null;
  officerVerified: boolean;
  isLoading: boolean;
  login: (idNumber: string, password: string) => Promise<void>;
  verifyOfficer: (password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [officerVerified, setOfficerVerified] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      setIsLoading(false);
      return;
    }

    apiClient
      .get<{ success: boolean; data: { user: AuthUser; officerVerified: boolean } }>('/auth/me')
      .then((res) => {
        setUser(res.data.data.user);
        setOfficerVerified(res.data.data.officerVerified);
      })
      .catch(() => {
        localStorage.removeItem('token');
        setUser(null);
        setOfficerVerified(false);
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, []);

  async function login(idNumber: string, password: string): Promise<void> {
    const res = await apiClient.post<{
      success: boolean;
      data: { token: string; user: AuthUser };
    }>('/auth/login', { idNumber, password });

    localStorage.setItem('token', res.data.data.token);
    setUser(res.data.data.user);
    setOfficerVerified(false);
  }

  async function verifyOfficer(password: string): Promise<void> {
    const res = await apiClient.post<{ success: boolean; data: { token: string } }>(
      '/auth/verify-officer',
      { password }
    );

    localStorage.setItem('token', res.data.data.token);
    setOfficerVerified(true);
  }

  function logout(): void {
    localStorage.removeItem('token');
    setUser(null);
    setOfficerVerified(false);
  }

  return (
    <AuthContext.Provider
      value={{ user, officerVerified, isLoading, login, verifyOfficer, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

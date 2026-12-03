import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api } from './api';

export type Profile = {
  user_id: number;
  native_language: string;
  level: string;
  goal: string;
  daily_minutes: number;
  xp: number;
  streak: number;
  longest_streak: number;
  last_active_date: string | null;
  onboarding_complete: number;
  theme: string;
  voice_speed: number;
  accent: string;
  english_only: number;
  reminders: number;
  plan: string;
};

export type Subscription = {
  plan: string;
  status: string;
  provider: string;
  current_period_end: string | null;
};

export type User = {
  id: number;
  email: string;
  name: string;
  role: 'user' | 'admin';
  profile: Profile;
  subscription: Subscription | null;
};

export type AiStatus = {
  configured: boolean;
  model?: string;
  provider?: string;
  audio?: boolean;
  message?: string;
};

type AuthState = {
  user: User | null;
  ai: AiStatus | null;
  loading: boolean;
  refresh: () => Promise<void>;
  login: (identifier: string, password: string) => Promise<User>;
  signup: (name: string, email: string, password: string) => Promise<User>;
  logout: () => Promise<void>;
  setUser: (user: User | null) => void;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ai, setAi] = useState<AiStatus | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const data = await api<{ user: User; ai: AiStatus }>('/auth/me');
      setUser(data.user);
      setAi(data.ai);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const login = useCallback(async (identifier: string, password: string) => {
    const data = await api<{ user: User }>('/auth/login', {
      method: 'POST',
      body: { identifier, password },
    });
    setUser(data.user);
    return data.user;
  }, []);

  const signup = useCallback(async (name: string, email: string, password: string) => {
    const data = await api<{ user: User }>('/auth/signup', {
      method: 'POST',
      body: { name, email, password },
    });
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await api('/auth/logout', { method: 'POST' });
    } finally {
      setUser(null);
    }
  }, []);

  const value = useMemo<AuthState>(
    () => ({ user, ai, loading, refresh, login, signup, logout, setUser }),
    [user, ai, loading, refresh, login, signup, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}

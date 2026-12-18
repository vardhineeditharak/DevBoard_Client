import React, { createContext, useContext, useEffect, useState } from 'react';
import { api, setAccessToken } from '../lib/api';
import type { User } from '../types';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  demoLogin: () => Promise<void>;
  register: (
    name: string,
    email: string,
    password: string,
    options?: { roleTitle?: string; workspaceName?: string }
  ) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = async () => {
    try {
      const { data } = await api.get('/auth/me');
      setUser(data.user);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshUser();
  }, []);

  const login = async (email: string, password: string) => {
    const { data } = await api.post('/auth/login', { email, password });
    if (data.token) setAccessToken(data.token);
    setUser(data.user);
  };

  const demoLogin = async () => {
    const { data } = await api.post('/auth/demo');
    if (data.token) setAccessToken(data.token);
    setUser(data.user);
  };

  const register = async (
    name: string,
    email: string,
    password: string,
    options?: { roleTitle?: string; workspaceName?: string }
  ) => {
    const { data } = await api.post('/auth/register', {
      name,
      email,
      password,
      ...(options?.roleTitle ? { roleTitle: options.roleTitle } : {}),
      ...(options?.workspaceName ? { workspaceName: options.workspaceName } : {}),
    });
    if (data.token) setAccessToken(data.token);
    setUser(data.user);
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Ignore network errors during logout; clear local session state
    } finally {
      setAccessToken(null);
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, demoLogin, register, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

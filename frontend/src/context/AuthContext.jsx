import { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react';
import { authService } from '../services/authService';

const AuthContext = createContext(null);

function readStoredUser() {
  const raw = localStorage.getItem('hf_user') || sessionStorage.getItem('hf_user');
  return raw ? JSON.parse(raw) : null;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readStoredUser);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('hf_token') || sessionStorage.getItem('hf_token');
    if (!token) {
      setLoading(false);
      return;
    }
    authService
      .me()
      .then((data) => setUser(data))
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  const persist = (store, token, userData) => {
    store.setItem('hf_token', token);
    store.setItem('hf_user', JSON.stringify(userData));
  };

  const login = useCallback(async (email, password, rememberMe) => {
    const data = await authService.login({ email, password, rememberMe });
    const store = rememberMe ? localStorage : sessionStorage;
    persist(store, data.token, data.user);
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(async (payload) => {
    const data = await authService.register(payload);
    persist(sessionStorage, data.token, data.user);
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } catch {
      // token may already be invalid; clear local state regardless
    }
    localStorage.removeItem('hf_token');
    localStorage.removeItem('hf_user');
    sessionStorage.removeItem('hf_token');
    sessionStorage.removeItem('hf_user');
    setUser(null);
  }, []);

  const value = useMemo(() => ({ user, setUser, login, register, logout, loading }), [user, login, register, logout, loading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { api, getApiError } from '../services/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const stored = localStorage.getItem('stockit_user');
    return stored ? JSON.parse(stored) : null;
  });
  const [token, setToken] = useState(() => localStorage.getItem('stockit_token'));
  const [booting, setBooting] = useState(Boolean(token));

  useEffect(() => {
    const verifySession = async () => {
      if (!token) {
        setBooting(false);
        return;
      }

      try {
        const { data } = await api.get('/auth/me');
        setUser(data.user);
        localStorage.setItem('stockit_user', JSON.stringify(data.user));
      } catch {
        setToken(null);
        setUser(null);
        localStorage.removeItem('stockit_token');
        localStorage.removeItem('stockit_user');
      } finally {
        setBooting(false);
      }
    };

    verifySession();
  }, [token]);

  const persistSession = useCallback((nextUser, nextToken) => {
    setUser(nextUser);
    setToken(nextToken);
    localStorage.setItem('stockit_user', JSON.stringify(nextUser));
    localStorage.setItem('stockit_token', nextToken);
  }, []);

  const login = useCallback(async (credentials) => {
    try {
      const { data } = await api.post('/auth/login', credentials);
      persistSession(data.user, data.token);
      return { ok: true };
    } catch (error) {
      return { ok: false, message: getApiError(error) };
    }
  }, [persistSession]);

  const register = useCallback(async (payload) => {
    try {
      const { data } = await api.post('/auth/register', payload);
      persistSession(data.user, data.token);
      return { ok: true };
    } catch (error) {
      return { ok: false, message: getApiError(error) };
    }
  }, [persistSession]);

  const logout = useCallback(() => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('stockit_token');
    localStorage.removeItem('stockit_user');
  }, []);

  const value = useMemo(
    () => ({
      user,
      token,
      booting,
      isAuthenticated: Boolean(user && token),
      login,
      logout,
      register,
    }),
    [booting, login, logout, register, token, user],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider.');
  }

  return context;
};

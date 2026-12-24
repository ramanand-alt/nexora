import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api } from '../lib/api';
import { applyTheme } from '../lib/theme';

const AuthContext = createContext(null);
const TOKEN_KEY = 'nexora_token';
const USER_KEY = 'nexora_user';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));

  // Load user from localStorage on mount
  useEffect(() => {
    const storedUser = localStorage.getItem(USER_KEY);

    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch {
        localStorage.removeItem(USER_KEY);
      }
    }

    if (!token) {
      setLoading(false);
      return;
    }

    api.me(token)
      .then(({ user: authenticatedUser, token: freshToken }) => {
        if (authenticatedUser) setUser(authenticatedUser);
        if (authenticatedUser) {
          localStorage.setItem(USER_KEY, JSON.stringify(authenticatedUser));
          applyTheme(authenticatedUser.settings?.display?.theme || localStorage.getItem('nexora_theme') || 'system');
        }
        if (freshToken) {
          localStorage.setItem(TOKEN_KEY, freshToken);
          setToken(freshToken);
        }
      })
      .catch((err) => {
        const status = err?.status;
        if (status === 401 || status === 403) {
          localStorage.removeItem(TOKEN_KEY);
          localStorage.removeItem(USER_KEY);
          setToken(null);
          setUser(null);
          return;
        }
        console.error('Session verification failed; keeping cached session:', err);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!token) return undefined;
    const refreshPlan = () => {
      if (document.visibilityState !== 'visible') return;
      api.me(token)
        .then(({ user: authenticatedUser }) => {
          if (!authenticatedUser) return;
          setUser(authenticatedUser);
          localStorage.setItem(USER_KEY, JSON.stringify(authenticatedUser));
        })
        .catch(() => {});
    };
    document.addEventListener('visibilitychange', refreshPlan);
    return () => document.removeEventListener('visibilitychange', refreshPlan);
  }, [token]);

  const login = useCallback(async (email, password) => {
    const { token, user } = await api.login({ email, password });
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    applyTheme(user.settings?.display?.theme || 'system');
    setToken(token);
    setUser(user);
    return user;
  }, []);

  const signup = useCallback(async (payload) => {
    const { token, user } = await api.signup(payload);
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    applyTheme(user.settings?.display?.theme || 'system');
    setToken(token);
    setUser(user);
    return user;
  }, []);

  const googleLogin = useCallback(async (credential) => {
    const result = await api.googleLogin(credential);
    const authenticatedUser = {
      ...result.user,
      needsProfileCompletion: result.needsProfileCompletion,
    };
    localStorage.setItem(TOKEN_KEY, result.token);
    localStorage.setItem(USER_KEY, JSON.stringify(authenticatedUser));
    applyTheme(authenticatedUser.settings?.display?.theme || 'system');
    setToken(result.token);
    setUser(authenticatedUser);
    return { ...result, user: authenticatedUser };
  }, []);

  const restoreSession = useCallback(async (nextToken) => {
    const { user: authenticatedUser } = await api.me(nextToken);
    localStorage.setItem(TOKEN_KEY, nextToken);
    localStorage.setItem(USER_KEY, JSON.stringify(authenticatedUser));
    applyTheme(authenticatedUser.settings?.display?.theme || 'system');
    setToken(nextToken);
    setUser(authenticatedUser);
    return authenticatedUser;
  }, []);

  const updateUser = useCallback((updatedUser) => {
    localStorage.setItem(USER_KEY, JSON.stringify(updatedUser));
    setUser(updatedUser);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setToken(null);
    setUser(null);
  }, []);

  const isAuthenticated = Boolean(token && user);
  const isGuest = !loading && !isAuthenticated;

  // IMPORTANT: Expose setUser so Profile.jsx can update it
  return (
    <AuthContext.Provider value={{ user, token, loading, isAuthenticated, isGuest, login, signup, googleLogin, restoreSession, logout, setUser, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
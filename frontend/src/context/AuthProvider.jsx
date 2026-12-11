import { useCallback, useEffect, useMemo, useState } from 'react';
import { SESSION_EXPIRED_EVENT, tokenStorage } from '../services/api.js';
import * as authService from '../services/authService.js';
import { AuthContext } from './authContext.js';

// status: 'loading' while a stored token is being checked, then 'authenticated' or 'anonymous'.
export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState(() => (tokenStorage.get() ? 'loading' : 'anonymous'));

  useEffect(() => {
    if (!tokenStorage.get()) return undefined;

    let active = true;
    authService
      .getCurrentUser()
      .then((currentUser) => {
        if (!active) return;
        setUser(currentUser);
        setStatus('authenticated');
      })
      .catch(() => {
        // A 401 already cleared the token (see api.js). For network errors the token
        // is kept, so the session is restored on the next visit.
        if (active) setStatus('anonymous');
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    function handleSessionExpired() {
      setUser(null);
      setStatus('anonymous');
    }
    window.addEventListener(SESSION_EXPIRED_EVENT, handleSessionExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, handleSessionExpired);
  }, []);

  const startSession = useCallback(({ user: sessionUser, token }) => {
    tokenStorage.set(token);
    setUser(sessionUser);
    setStatus('authenticated');
    return sessionUser;
  }, []);

  const login = useCallback(
    async (credentials) => startSession(await authService.login(credentials)),
    [startSession],
  );

  const register = useCallback(
    async (details) => startSession(await authService.register(details)),
    [startSession],
  );

  const logout = useCallback(() => {
    tokenStorage.clear();
    setUser(null);
    setStatus('anonymous');
  }, []);

  const value = useMemo(
    () => ({
      user,
      status,
      isAuthenticated: status === 'authenticated',
      isAdmin: user?.role === 'ADMIN',
      login,
      register,
      logout,
    }),
    [user, status, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

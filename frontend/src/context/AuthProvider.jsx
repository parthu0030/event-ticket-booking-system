import { startTransition, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import useToast from '../hooks/useToast.js';
import { SESSION_EXPIRED_EVENT, sessionHint } from '../services/api.js';
import * as authService from '../services/authService.js';
import { AuthContext } from './authContext.js';

// One session check at a time: React's development StrictMode runs effects twice, and
// both runs share this request instead of each sending their own.
let pendingSessionCheck = null;
function checkSession() {
  pendingSessionCheck ??= authService.getCurrentUser().finally(() => {
    pendingSessionCheck = null;
  });
  return pendingSessionCheck;
}

// status: 'loading' while an earlier session is being checked, then 'authenticated' or 'anonymous'.
// Pages wait for 'loading' to finish, so a signed-in user never sees the signed-out interface flash.
export default function AuthProvider({ children }) {
  const navigate = useNavigate();
  const showToast = useToast();
  const [session, setSession] = useState(() => ({
    user: null,
    status: sessionHint.exists() ? 'loading' : 'anonymous',
  }));
  // Read in event handlers only, to tell a session ending mid-use from one that had already expired.
  const signedInRef = useRef(false);

  const applyUser = useCallback((user) => {
    signedInRef.current = Boolean(user);
    if (user) sessionHint.set();
    else sessionHint.clear();
    setSession({ user, status: user ? 'authenticated' : 'anonymous' });
  }, []);

  // Restore an earlier session from the HttpOnly cookie. Visitors who never signed in skip this.
  useEffect(() => {
    if (!sessionHint.exists()) return undefined;

    let active = true;
    checkSession()
      .then((user) => {
        if (active) applyUser(user);
      })
      .catch((error) => {
        if (!active) return;
        if (error.response?.status === 401) {
          applyUser(null);
        } else {
          // The API could not be reached. Show the signed-out interface for now, but keep
          // the hint so the next visit tries again.
          setSession({ user: null, status: 'anonymous' });
        }
      });

    return () => {
      active = false;
    };
  }, [applyUser]);

  // Any request answered with 401 (see api.js) ends the session in this tab.
  useEffect(() => {
    function handleSessionExpired() {
      if (signedInRef.current) {
        showToast({ title: 'Your session has ended', description: 'Log in again to continue.', tone: 'error' });
      }
      applyUser(null);
    }
    window.addEventListener(SESSION_EXPIRED_EVENT, handleSessionExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, handleSessionExpired);
  }, [applyUser, showToast]);

  // Keep other tabs in step: they share the cookie, so a login or logout there applies here too.
  useEffect(() => {
    function handleStorage(event) {
      if (event.key !== sessionHint.key) return;
      if (!event.newValue) {
        applyUser(null);
        return;
      }
      checkSession()
        .then(applyUser)
        .catch(() => {});
    }
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [applyUser]);

  const login = useCallback(
    async (credentials) => {
      const user = await authService.login(credentials);
      applyUser(user);
      return user;
    },
    [applyUser],
  );

  const register = useCallback(
    async (details) => {
      const user = await authService.register(details);
      applyUser(user);
      return user;
    },
    [applyUser],
  );

  // The cookie is HttpOnly, so only the API can clear it. If that request fails the user
  // stays signed in (the cookie would still work) and the caller reports the error.
  const logout = useCallback(async () => {
    await authService.logout();
    // One transition, so guarded pages never render signed-out before the move home.
    startTransition(() => {
      applyUser(null);
      navigate('/', { replace: true });
    });
  }, [applyUser, navigate]);

  const { user, status } = session;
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

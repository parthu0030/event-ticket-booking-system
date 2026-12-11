import { useCallback, useState } from 'react';
import { getErrorMessage } from '../utils/errors.js';
import useAuth from './useAuth.js';
import useToast from './useToast.js';

// Shared by the account menu, the profile page and the admin sidebar.
export default function useLogout() {
  const { logout } = useAuth();
  const showToast = useToast();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleLogout = useCallback(async () => {
    setIsLoggingOut(true);
    try {
      // Clears the session cookie on the server, then the signed-in state, then goes home.
      await logout();
      showToast({ title: 'You’re logged out' });
    } catch (error) {
      // The cookie could not be cleared, so the user is still signed in. Say so.
      setIsLoggingOut(false);
      showToast({ title: 'We couldn’t log you out', description: getErrorMessage(error), tone: 'error' });
    }
  }, [logout, showToast]);

  return { logout: handleLogout, isLoggingOut };
}

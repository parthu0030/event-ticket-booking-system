import { Navigate, Outlet, useLocation } from 'react-router';
import useAuth from '../../hooks/useAuth.js';
import { loginRedirectState } from '../../utils/authRedirect.js';
import Spinner from '../ui/Spinner.jsx';

// Sends signed-out visitors to /login and brings them back here afterwards. The API
// enforces the same rule on every request; this only shapes the interface.
export default function ProtectedRoute() {
  const { status } = useAuth();
  const location = useLocation();

  if (status === 'loading') return <Spinner label="Checking your session" />;
  if (status !== 'authenticated') {
    return <Navigate to="/login" replace state={loginRedirectState(location)} />;
  }
  return <Outlet />;
}

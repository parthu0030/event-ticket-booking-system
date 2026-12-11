import { Navigate, Outlet, useLocation } from 'react-router';
import useAuth from '../../hooks/useAuth.js';
import { getReturnTo } from '../../utils/authRedirect.js';
import Spinner from '../ui/Spinner.jsx';

// Login and register are only for signed-out visitors. This is also the one place that
// sends a user on after they log in or register: back to the page that asked them to,
// with that page's state (e.g. the tickets they were about to book), or home.
export default function GuestRoute() {
  const { status } = useAuth();
  const location = useLocation();

  if (status === 'loading') return <Spinner label="Checking your session" />;
  if (status === 'authenticated') {
    const { to, state } = getReturnTo(location.state);
    return <Navigate to={to} state={state} replace />;
  }
  return <Outlet />;
}

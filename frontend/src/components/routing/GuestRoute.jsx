import { Navigate, Outlet, useLocation } from 'react-router';
import useAuth from '../../hooks/useAuth.js';
import { getReturnTo } from '../../utils/authRedirect.js';
import Spinner from '../ui/Spinner.jsx';

// A new account with no page to go back to is offered Gather Match onboarding. It is
// optional: the page lets the user skip it and use Gather straight away.
const ONBOARDING = { to: '/for-you', state: { welcome: true } };

// Login and register are only for signed-out visitors. This is also the one place that
// sends a user on after they log in or register: back to the page that asked them to,
// with that page's state (e.g. the tickets they were about to book), or else home (after
// login) or Gather Match onboarding (after registering).
export default function GuestRoute() {
  const { status } = useAuth();
  const location = useLocation();

  if (status === 'loading') return <Spinner label="Checking your session" />;
  if (status === 'authenticated') {
    const fallback = location.pathname === '/register' ? ONBOARDING : undefined;
    const { to, state } = getReturnTo(location.state, fallback);
    return <Navigate to={to} state={state} replace />;
  }
  return <Outlet />;
}

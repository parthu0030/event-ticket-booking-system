import { Navigate, Outlet, useLocation } from 'react-router';
import useAuth from '../../hooks/useAuth.js';
import Spinner from '../ui/Spinner.jsx';

// Login and register are only for signed-out visitors.
export default function GuestRoute() {
  const { status } = useAuth();
  const location = useLocation();

  if (status === 'loading') return <Spinner label="Checking your session" />;
  if (status === 'authenticated') return <Navigate to={location.state?.from ?? '/'} replace />;
  return <Outlet />;
}

import { ShieldAlert } from 'lucide-react';
import { Navigate, Outlet, useLocation } from 'react-router';
import useAuth from '../../hooks/useAuth.js';
import { loginRedirectState } from '../../utils/authRedirect.js';
import Container from '../layout/Container.jsx';
import Button from '../ui/Button.jsx';
import EmptyState from '../ui/EmptyState.jsx';
import Spinner from '../ui/Spinner.jsx';

// Admin pages: signed-out visitors go to /login; signed-in customers see a 403 message.
// Hiding the admin links is not the protection: every admin endpoint checks the ADMIN
// role on the server (authorize('ADMIN')), so this only shapes the interface.
export default function AdminRoute() {
  const { status, isAdmin } = useAuth();
  const location = useLocation();

  if (status === 'loading') return <Spinner label="Checking your session" />;
  if (status !== 'authenticated') {
    return <Navigate to="/login" replace state={loginRedirectState(location)} />;
  }
  if (!isAdmin) {
    return (
      <Container className="py-16">
        <EmptyState
          icon={ShieldAlert}
          title="You don’t have access to this page"
          description="The admin dashboard is only available to Gather administrators."
          action={<Button to="/">Back to home</Button>}
        />
      </Container>
    );
  }
  return <Outlet />;
}

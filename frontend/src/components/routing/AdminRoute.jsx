import { ShieldAlert } from 'lucide-react';
import { Navigate, Outlet, useLocation } from 'react-router';
import useAuth from '../../hooks/useAuth.js';
import useDocumentTitle from '../../hooks/useDocumentTitle.js';
import MainLayout from '../../layouts/MainLayout.jsx';
import { loginRedirectState } from '../../utils/authRedirect.js';
import Container from '../layout/Container.jsx';
import Button from '../ui/Button.jsx';
import EmptyState from '../ui/EmptyState.jsx';
import Spinner from '../ui/Spinner.jsx';

function NoAccess() {
  useDocumentTitle('No access');
  return (
    <MainLayout>
      <Container className="py-16">
        <EmptyState
          icon={ShieldAlert}
          title="You don’t have access to this page"
          description="The admin dashboard is only available to Gather administrators."
          action={<Button to="/">Back to home</Button>}
        />
      </Container>
    </MainLayout>
  );
}

// Admin pages: signed-out visitors go to /login and come back afterwards; signed-in
// customers see a "no access" page inside the public site. This only shapes the
// interface. The protection is on the server: every admin endpoint runs
// authorize('ADMIN') against the role stored in the database, and answers 403 otherwise.
export default function AdminRoute() {
  const { status, isAdmin } = useAuth();
  const location = useLocation();

  if (status === 'loading') {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Spinner label="Checking your session" />
      </div>
    );
  }
  if (status !== 'authenticated') {
    return <Navigate to="/login" replace state={loginRedirectState(location)} />;
  }
  if (!isAdmin) return <NoAccess />;
  return <Outlet />;
}

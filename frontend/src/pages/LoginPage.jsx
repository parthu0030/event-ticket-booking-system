import { LogIn } from 'lucide-react';
import { Link } from 'react-router';
import EmptyState from '../components/EmptyState.jsx';
import useDocumentTitle from '../hooks/useDocumentTitle.js';

export default function LoginPage() {
  useDocumentTitle('Log in');

  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight">Log in</h1>
      <p className="mt-3 text-muted">Welcome back. Log in to book tickets and manage your bookings.</p>
      <div className="mt-8">
        <EmptyState
          icon={LogIn}
          title="Sign-in form coming next"
          description="The login form will be connected when authentication is implemented."
        />
      </div>
      <p className="mt-6 text-sm text-muted">
        New to Gather?{' '}
        <Link to="/register" className="font-medium text-ink underline-offset-4 hover:underline">
          Create an account
        </Link>
      </p>
    </>
  );
}

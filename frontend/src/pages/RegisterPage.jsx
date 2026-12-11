import { UserPlus } from 'lucide-react';
import { Link } from 'react-router';
import EmptyState from '../components/EmptyState.jsx';
import useDocumentTitle from '../hooks/useDocumentTitle.js';

export default function RegisterPage() {
  useDocumentTitle('Create an account');

  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight">Create an account</h1>
      <p className="mt-3 text-muted">Join Gather to book tickets and keep track of your bookings.</p>
      <div className="mt-8">
        <EmptyState
          icon={UserPlus}
          title="Registration form coming next"
          description="The registration form will be connected when authentication is implemented."
        />
      </div>
      <p className="mt-6 text-sm text-muted">
        Already have an account?{' '}
        <Link to="/login" className="font-medium text-ink underline-offset-4 hover:underline">
          Log in
        </Link>
      </p>
    </>
  );
}

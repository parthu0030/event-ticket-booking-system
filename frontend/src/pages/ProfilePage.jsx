import { LayoutDashboard, LogOut, Ticket } from 'lucide-react';
import { useState } from 'react';
import Container from '../components/layout/Container.jsx';
import PageHeader from '../components/layout/PageHeader.jsx';
import Badge from '../components/ui/Badge.jsx';
import Button from '../components/ui/Button.jsx';
import useAuth from '../hooks/useAuth.js';
import useDocumentTitle from '../hooks/useDocumentTitle.js';
import useToast from '../hooks/useToast.js';
import { getErrorMessage } from '../utils/errors.js';
import { formatShortDate } from '../utils/format.js';

export default function ProfilePage() {
  useDocumentTitle('Profile');
  const { user, isAdmin, logout } = useAuth();
  const showToast = useToast();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  async function handleLogout() {
    setIsLoggingOut(true);
    try {
      await logout();
      showToast({ title: 'You’re logged out' });
    } catch (error) {
      setIsLoggingOut(false);
      showToast({ title: 'We couldn’t log you out', description: getErrorMessage(error), tone: 'error' });
    }
  }

  return (
    <Container className="py-8 sm:py-10">
      <PageHeader title="Profile" description="Your Gather account." />

      <div className="mt-8 grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <section aria-labelledby="account-title" className="rounded-2xl border border-line bg-white p-6">
          <div className="flex items-center gap-4">
            <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-ink text-lg font-semibold text-white">
              {user.name.trim().charAt(0).toUpperCase()}
            </span>
            <div className="min-w-0">
              <h2 id="account-title" className="truncate text-lg font-semibold">
                {user.name}
              </h2>
              <p className="truncate text-sm text-muted">{user.email}</p>
            </div>
          </div>
          <dl className="mt-6 divide-y divide-line border-t border-line text-sm">
            <div className="flex justify-between gap-4 py-3.5">
              <dt className="text-muted">Account type</dt>
              <dd>{isAdmin ? <Badge tone="dark">Administrator</Badge> : <Badge>Customer</Badge>}</dd>
            </div>
            {user.createdAt && (
              <div className="flex justify-between gap-4 py-3.5">
                <dt className="text-muted">Member since</dt>
                <dd>{formatShortDate(user.createdAt)}</dd>
              </div>
            )}
          </dl>
        </section>

        <section aria-label="Shortcuts" className="space-y-3">
          <Button to="/my-bookings" variant="secondary" align="start" className="w-full">
            <Ticket aria-hidden="true" className="size-4" />
            My bookings
          </Button>
          {isAdmin && (
            <Button to="/admin" variant="secondary" align="start" className="w-full">
              <LayoutDashboard aria-hidden="true" className="size-4" />
              Admin dashboard
            </Button>
          )}
          <Button variant="secondary" align="start" className="w-full" onClick={handleLogout} loading={isLoggingOut}>
            {!isLoggingOut && <LogOut aria-hidden="true" className="size-4" />}
            {isLoggingOut ? 'Logging out…' : 'Log out'}
          </Button>
        </section>
      </div>
    </Container>
  );
}

import { ArrowRight, LayoutDashboard, LogOut, Pencil, Ticket } from 'lucide-react';
import { useState } from 'react';
import Container from '../components/layout/Container.jsx';
import PageHeader from '../components/layout/PageHeader.jsx';
import PreferenceSummary from '../components/match/PreferenceSummary.jsx';
import PreferencesForm from '../components/match/PreferencesForm.jsx';
import Alert from '../components/ui/Alert.jsx';
import Badge from '../components/ui/Badge.jsx';
import Button from '../components/ui/Button.jsx';
import Skeleton from '../components/ui/Skeleton.jsx';
import useAsync from '../hooks/useAsync.js';
import useAuth from '../hooks/useAuth.js';
import usePageMeta from '../hooks/usePageMeta.js';
import useLogout from '../hooks/useLogout.js';
import * as preferenceService from '../services/preferenceService.js';
import { getErrorMessage } from '../utils/errors.js';
import { formatShortDate } from '../utils/format.js';

// Gather Match preferences, editable here as well as on the For You page.
function MatchPreferences() {
  const { data, error, reload, setData } = useAsync(() => preferenceService.getPreferences(), []);
  const [editing, setEditing] = useState(false);

  let content;
  if (error && !data) {
    content = (
      <Alert title="We couldn’t load your preferences">
        {getErrorMessage(error)}{' '}
        <button type="button" onClick={reload} className="font-medium text-ink underline underline-offset-2">
          Try again
        </button>
      </Alert>
    );
  } else if (!data) {
    content = <Skeleton className="h-8 w-2/3" />;
  } else if (editing) {
    content = (
      <PreferencesForm
        preferences={data}
        onSaved={(saved) => {
          setData(saved);
          setEditing(false);
        }}
        onCancel={() => setEditing(false)}
      />
    );
  } else if (data.saved) {
    content = <PreferenceSummary preferences={data} />;
  } else {
    content = <p className="text-sm text-muted">Not set yet. Gather shows every upcoming event until you choose some.</p>;
  }

  return (
    <section aria-labelledby="match-preferences-title" className="mt-6 rounded-2xl border border-line bg-white p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 id="match-preferences-title" className="text-lg font-semibold">
            Gather Match preferences
          </h2>
          <p className="mt-1 text-sm text-muted">The interests, city and budget used to rank your For You page.</p>
        </div>
        {data && !editing && (
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => setEditing(true)}>
              <Pencil aria-hidden="true" className="size-4" />
              {data.saved ? 'Edit preferences' : 'Set preferences'}
            </Button>
            <Button to="/for-you" variant="ghost">
              See your matches
              <ArrowRight aria-hidden="true" className="size-4" />
            </Button>
          </div>
        )}
      </div>
      <div className="mt-5">{content}</div>
    </section>
  );
}

export default function ProfilePage() {
  usePageMeta({ title: 'Profile', noindex: true });
  const { user, isAdmin } = useAuth();
  const { logout: handleLogout, isLoggingOut } = useLogout();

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

      <MatchPreferences />
    </Container>
  );
}

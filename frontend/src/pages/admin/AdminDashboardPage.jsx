import { CalendarPlus } from 'lucide-react';
import { Link } from 'react-router';
import EventAdminStatus from '../../components/admin/EventAdminStatus.jsx';
import StatCard from '../../components/admin/StatCard.jsx';
import AvailabilityMeter from '../../components/events/AvailabilityMeter.jsx';
import Button from '../../components/ui/Button.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import ErrorState from '../../components/ui/ErrorState.jsx';
import Skeleton from '../../components/ui/Skeleton.jsx';
import useAsync from '../../hooks/useAsync.js';
import useDocumentTitle from '../../hooks/useDocumentTitle.js';
import * as eventService from '../../services/eventService.js';
import { isPastEvent, isSellingFast, isSoldOut, seatsSold } from '../../utils/events.js';
import { formatDayAndTime } from '../../utils/format.js';

const sum = (items, pick) => items.reduce((total, item) => total + pick(item), 0);
const number = (value) => value.toLocaleString('en-IN');

function EventList({ title, events, emptyText }) {
  return (
    <section aria-label={title} className="rounded-2xl border border-line bg-white">
      <h2 className="border-b border-line px-5 py-4 text-base font-semibold">{title}</h2>
      {events.length === 0 ? (
        <p className="px-5 py-8 text-sm text-muted">{emptyText}</p>
      ) : (
        <ul className="divide-y divide-line">
          {events.map((event) => (
            <li key={event.id} className="grid gap-3 px-5 py-4 sm:grid-cols-[minmax(0,1fr)_12rem] sm:items-center sm:gap-6">
              <div className="min-w-0">
                <Link to={`/admin/events/${event.id}/edit`} className="block truncate font-medium hover:underline hover:underline-offset-4">
                  {event.name}
                </Link>
                <p className="mt-0.5 truncate text-sm text-muted">
                  {formatDayAndTime(event.date)} · {event.city}
                </p>
              </div>
              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2 text-xs text-muted">
                  <span className="tabular-nums">
                    {number(event.availableSeats)} / {number(event.totalSeats)} left
                  </span>
                  <EventAdminStatus event={event} />
                </div>
                <AvailabilityMeter event={event} showLabel={false} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function AdminDashboardPage() {
  useDocumentTitle('Admin overview');
  const { data, error, isLoading, reload } = useAsync(() => eventService.listEvents({ includePast: true }), []);

  if (error && !data) return <ErrorState title="We couldn’t load events" error={error} onRetry={reload} />;

  if (isLoading && !data) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-hidden="true">
        {[0, 1, 2, 3].map((index) => (
          <Skeleton key={index} className="h-28 rounded-xl" />
        ))}
      </div>
    );
  }

  const events = data;
  if (events.length === 0) {
    return (
      <EmptyState
        icon={CalendarPlus}
        title="No events yet"
        description="Create your first event and it will appear on the homepage straight away."
        action={<Button to="/admin/events/new">Create event</Button>}
      />
    );
  }

  const upcoming = events.filter((event) => !isPastEvent(event));
  const ticketsSold = sum(events, seatsSold);
  const capacity = sum(upcoming, (event) => event.totalSeats);
  const openSeats = sum(upcoming, (event) => event.availableSeats);
  const soldOut = upcoming.filter(isSoldOut);
  const needsAttention = upcoming.filter((event) => isSoldOut(event) || isSellingFast(event));

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Overview</h1>
        <p className="mt-1 text-sm text-muted">Live figures from the events and bookings in the database.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Upcoming events" value={number(upcoming.length)} detail={`${number(events.length - upcoming.length)} ended`} />
        <StatCard label="Tickets booked" value={number(ticketsSold)} detail="Confirmed tickets across all events" />
        <StatCard
          label="Seats still available"
          value={number(openSeats)}
          detail={capacity ? `${Math.round((openSeats / capacity) * 100)}% of upcoming capacity` : 'No upcoming capacity'}
        />
        <StatCard label="Sold out" value={number(soldOut.length)} detail="Upcoming events with no seats left" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <EventList title="Next up" events={upcoming.slice(0, 5)} emptyText="There are no upcoming events." />
        <EventList
          title="Low availability"
          events={needsAttention.slice(0, 5)}
          emptyText="No upcoming event is selling out. Events with few seats left appear here."
        />
      </div>

      <div className="flex justify-end">
        <Button to="/admin/events" variant="secondary">
          Manage all events
        </Button>
      </div>
    </div>
  );
}

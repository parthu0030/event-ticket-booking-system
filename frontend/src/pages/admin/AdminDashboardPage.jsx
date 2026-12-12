import { CalendarPlus, RotateCw } from 'lucide-react';
import { Link } from 'react-router';
import EventAdminStatus from '../../components/admin/EventAdminStatus.jsx';
import StatCard from '../../components/admin/StatCard.jsx';
import AvailabilityMeter from '../../components/events/AvailabilityMeter.jsx';
import Button from '../../components/ui/Button.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import ErrorState from '../../components/ui/ErrorState.jsx';
import Skeleton from '../../components/ui/Skeleton.jsx';
import useAsync from '../../hooks/useAsync.js';
import usePageMeta from '../../hooks/usePageMeta.js';
import * as eventService from '../../services/eventService.js';
import { summarizeEvents } from '../../utils/adminEvents.js';
import { isPastEvent, isSellingFast, isSoldOut } from '../../utils/events.js';
import { formatDayAndTime, pluralize } from '../../utils/format.js';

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
  usePageMeta({ title: 'Admin overview', noindex: true });
  const { data, error, isLoading, reload } = useAsync(() => eventService.listEvents({ includePast: true }), []);

  const header = (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Overview</h1>
        <p className="mt-1 text-sm text-muted">Figures read from the event records when this page loaded.</p>
      </div>
      {data && (
        <Button variant="secondary" size="sm" onClick={reload} loading={isLoading} className="self-start sm:self-auto">
          {!isLoading && <RotateCw aria-hidden="true" className="size-4" />}
          Refresh
        </Button>
      )}
    </div>
  );

  if (error && !data) {
    return (
      <div className="space-y-8">
        {header}
        <ErrorState title="We couldn’t load events" error={error} onRetry={reload} />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="space-y-8">
        {header}
        <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4" aria-hidden="true">
          {[0, 1, 2, 3].map((index) => (
            <Skeleton key={index} className="h-28 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  const events = data;
  if (events.length === 0) {
    return (
      <div className="space-y-8">
        {header}
        <EmptyState
          icon={CalendarPlus}
          title="No events yet"
          description="Create your first event and it will appear on the website straight away."
          action={<Button to="/admin/events/new">Create event</Button>}
        />
      </div>
    );
  }

  const stats = summarizeEvents(events);
  const upcoming = events.filter((event) => !isPastEvent(event));
  const needsAttention = upcoming.filter((event) => isSoldOut(event) || isSellingFast(event));

  return (
    <div className="space-y-8">
      {header}

      {/* The figures, then the lists, rise in one after another once the events have loaded. */}
      <section aria-labelledby="events-figures" className="animate-rise">
        <h2 id="events-figures" className="mb-3 text-sm font-semibold text-muted">
          Events
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
          <StatCard label="Total events" count={stats.total} detail="Every event in the database" />
          <StatCard label="Upcoming events" count={stats.upcoming} detail="Not started yet, so open for booking" />
          <StatCard label="Past events" count={stats.past} detail="Started or finished; bookings closed" />
          <StatCard
            label="Seats available"
            count={stats.seatsAvailable}
            detail={`Across the ${pluralize(stats.upcoming, 'upcoming event')}`}
          />
        </div>
      </section>

      <section aria-labelledby="booking-figures" className="animate-rise [animation-delay:80ms]">
        <h2 id="booking-figures" className="mb-3 text-sm font-semibold text-muted">
          Bookings
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Tickets booked"
            count={stats.ticketsBooked}
            detail="Confirmed tickets across all events: total seats minus seats available, which only bookings and cancellations change"
          />
          <StatCard
            label="Confirmed bookings"
            value="Not available"
            unavailable
            detail="The API has no admin endpoint for bookings, so the number of bookings cannot be shown. Tickets booked is exact."
          />
        </div>
      </section>

      <div className="grid animate-rise gap-6 [animation-delay:160ms] lg:grid-cols-2">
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

import { CalendarPlus, Search, SearchX } from 'lucide-react';
import { useState } from 'react';
import AddSeatsDialog from '../../components/admin/AddSeatsDialog.jsx';
import DeleteEventDialog from '../../components/admin/DeleteEventDialog.jsx';
import EventsTable from '../../components/admin/EventsTable.jsx';
import Button from '../../components/ui/Button.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import ErrorState from '../../components/ui/ErrorState.jsx';
import FilterChip from '../../components/ui/FilterChip.jsx';
import Skeleton from '../../components/ui/Skeleton.jsx';
import useAsync from '../../hooks/useAsync.js';
import useCity from '../../hooks/useCity.js';
import useDocumentTitle from '../../hooks/useDocumentTitle.js';
import useToast from '../../hooks/useToast.js';
import * as eventService from '../../services/eventService.js';
import { isPastEvent, isSoldOut } from '../../utils/events.js';
import { pluralize } from '../../utils/format.js';

const STATUS_FILTERS = [
  { value: 'all', label: 'All', matches: () => true },
  { value: 'on-sale', label: 'On sale', matches: (event) => !isPastEvent(event) && !isSoldOut(event) },
  { value: 'sold-out', label: 'Sold out', matches: (event) => !isPastEvent(event) && isSoldOut(event) },
  { value: 'ended', label: 'Ended', matches: isPastEvent },
];

export default function ManageEventsPage() {
  useDocumentTitle('Manage events');
  const showToast = useToast();
  const { refreshCities } = useCity();
  const { data, error, isLoading, reload, setData } = useAsync(() => eventService.listEvents({ includePast: true }), []);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('all');
  const [eventForSeats, setEventForSeats] = useState(null);
  const [eventToDelete, setEventToDelete] = useState(null);

  const events = data ?? [];
  const needle = query.trim().toLowerCase();
  const statusFilter = STATUS_FILTERS.find((option) => option.value === status);
  const visible = events.filter(
    (event) =>
      statusFilter.matches(event) &&
      (!needle || [event.name, event.code, event.city, event.venue].some((value) => value.toLowerCase().includes(needle))),
  );

  function handleSeatsAdded(updated, added) {
    setData((current) => current.map((event) => (event.id === updated.id ? updated : event)));
    setEventForSeats(null);
    showToast({ title: `${pluralize(added, 'seat')} added`, description: `${updated.name} now has ${updated.totalSeats.toLocaleString('en-IN')} seats.` });
  }

  function handleDeleted(deleted) {
    setData((current) => current.filter((event) => event.id !== deleted.id));
    setEventToDelete(null);
    refreshCities();
    showToast({ title: 'Event deleted', description: deleted.name });
  }

  let content;
  if (error && !data) content = <ErrorState title="We couldn’t load events" error={error} onRetry={reload} />;
  else if (isLoading && !data) content = <Skeleton className="h-96 rounded-xl" />;
  else if (events.length === 0) {
    content = (
      <EmptyState
        icon={CalendarPlus}
        title="No events yet"
        description="Events you create appear here, ready to edit, extend or remove."
        action={<Button to="/admin/events/new">Create event</Button>}
      />
    );
  } else if (visible.length === 0) {
    content = <EmptyState icon={SearchX} title="No events match" description="Try a different search or status." />;
  } else {
    content = <EventsTable events={visible} onAddSeats={setEventForSeats} onDelete={setEventToDelete} />;
  }

  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Events</h1>
          <p className="mt-1 text-sm text-muted">{data ? pluralize(events.length, 'event') : 'Loading…'}, including past events.</p>
        </div>
        <label className="relative sm:w-72">
          <span className="sr-only">Search events</span>
          <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Name, code, city or venue"
            className="h-10 w-full rounded-lg border border-line bg-white pr-3 pl-10 text-sm placeholder:text-neutral-400 focus:border-ink focus:ring-2 focus:ring-ink/10 focus:outline-none"
          />
        </label>
      </div>

      <div role="group" aria-label="Filter by status" className="mt-6 flex gap-2 overflow-x-auto pb-1 scrollbar-none">
        {STATUS_FILTERS.map((option) => (
          <FilterChip key={option.value} selected={status === option.value} onClick={() => setStatus(option.value)}>
            {option.label}
            <span className={status === option.value ? 'text-neutral-300' : 'text-muted'}>{events.filter(option.matches).length}</span>
          </FilterChip>
        ))}
      </div>

      <div className="mt-6">{content}</div>

      <AddSeatsDialog event={eventForSeats} onClose={() => setEventForSeats(null)} onAdded={handleSeatsAdded} />
      <DeleteEventDialog event={eventToDelete} onClose={() => setEventToDelete(null)} onDeleted={handleDeleted} />
    </div>
  );
}

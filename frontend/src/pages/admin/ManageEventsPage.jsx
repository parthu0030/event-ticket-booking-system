import { CalendarPlus, ChevronLeft, ChevronRight, Plus, Search, SearchX, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router';
import AddSeatsDialog from '../../components/admin/AddSeatsDialog.jsx';
import DeleteEventDialog from '../../components/admin/DeleteEventDialog.jsx';
import EventsTable from '../../components/admin/EventsTable.jsx';
import Button from '../../components/ui/Button.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import ErrorState from '../../components/ui/ErrorState.jsx';
import FilterChip from '../../components/ui/FilterChip.jsx';
import SelectField from '../../components/ui/SelectField.jsx';
import Skeleton from '../../components/ui/Skeleton.jsx';
import TextField from '../../components/ui/TextField.jsx';
import { fieldControl } from '../../components/ui/fieldUtils.js';
import useAsync from '../../hooks/useAsync.js';
import useCity from '../../hooks/useCity.js';
import usePageMeta from '../../hooks/usePageMeta.js';
import useToast from '../../hooks/useToast.js';
import * as eventService from '../../services/eventService.js';
import {
  ADMIN_SORT_OPTIONS,
  ADMIN_STATUS_FILTERS,
  DEFAULT_ADMIN_SORT,
  countAdminStatuses,
  filterAdminEvents,
  paginate,
  readAdminEventsState,
  sortAdminEvents,
} from '../../utils/adminEvents.js';
import { CATEGORY_NAMES } from '../../utils/categories.js';
import { pluralize } from '../../utils/format.js';

const SEARCH_DELAY_MS = 250;
const DEFAULTS = { status: 'all', sort: DEFAULT_ADMIN_SORT, page: '1' };
const number = (value) => value.toLocaleString('en-IN');

function Pagination({ page, pageCount, onChange }) {
  return (
    <nav aria-label="Pages" className="flex items-center justify-between gap-3">
      <Button variant="secondary" size="sm" onClick={() => onChange(page - 1)} disabled={page <= 1}>
        <ChevronLeft aria-hidden="true" className="size-4" />
        Previous
      </Button>
      <p className="text-sm text-muted tabular-nums">
        Page {page} of {pageCount}
      </p>
      <Button variant="secondary" size="sm" onClick={() => onChange(page + 1)} disabled={page >= pageCount}>
        Next
        <ChevronRight aria-hidden="true" className="size-4" />
      </Button>
    </nav>
  );
}

export default function ManageEventsPage() {
  usePageMeta({ title: 'Manage events', noindex: true });
  const showToast = useToast();
  const location = useLocation();
  const { refreshCities } = useCity();
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = readAdminEventsState(searchParams);
  // One request for every event, past ones included; the rest works on its result.
  const { data, error, reload, setData } = useAsync(() => eventService.listEvents({ includePast: true }), []);
  const [eventForSeats, setEventForSeats] = useState(null);
  const [eventToDelete, setEventToDelete] = useState(null);
  const summaryRef = useRef(null);
  const focusSummary = useRef(false);

  // Filter changes go back to page 1 unless `keepPage` is set. Defaults stay out of the URL.
  // Each change starts from the address bar rather than this render's copy of the query:
  // the search box updates the URL after a delay, and a filter picked in the meantime
  // would otherwise be overwritten by a stale copy.
  const updateParams = useCallback(
    (changes, { keepPage = false } = {}) => {
      setSearchParams(
        () => {
          const next = new URLSearchParams(window.location.search);
          for (const [key, value] of Object.entries(changes)) {
            if (value && value !== DEFAULTS[key]) next.set(key, value);
            else next.delete(key);
          }
          if (!keepPage) next.delete('page');
          return next;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );

  // ---- Search box: updates the URL after a short pause in typing, or at once on Enter.
  const [queryInput, setQueryInput] = useState(filters.q);
  const [syncedQuery, setSyncedQuery] = useState(filters.q);
  const searchTimer = useRef(null);
  if (filters.q !== syncedQuery) {
    // The URL changed elsewhere ("Clear filters", back/forward): show it in the box.
    setSyncedQuery(filters.q);
    if (filters.q !== queryInput.trim()) setQueryInput(filters.q);
  }
  useEffect(() => () => clearTimeout(searchTimer.current), []);

  function handleQueryChange(value) {
    setQueryInput(value);
    clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => updateParams({ q: value.trim() }), SEARCH_DELAY_MS);
  }

  function submitQuery(submitEvent) {
    submitEvent.preventDefault();
    clearTimeout(searchTimer.current);
    updateParams({ q: queryInput.trim() });
  }

  function clearFilters() {
    clearTimeout(searchTimer.current);
    setQueryInput('');
    updateParams({ q: '', category: '', from: '', to: '', status: '' });
  }

  // ---- Results.
  const events = useMemo(() => data ?? [], [data]);
  const counts = countAdminStatuses(events, filters);
  const sorted = sortAdminEvents(filterAdminEvents(events, filters), filters.sort);
  const pageData = paginate(sorted, filters.page);
  const hasFilters = Boolean(filters.q || filters.category || filters.from || filters.to || filters.status !== 'all');
  const returnTo = `${location.pathname}${location.search}`;

  function changePage(page) {
    focusSummary.current = true;
    updateParams({ page: String(page) }, { keepPage: true });
  }

  // After a page change, move focus to the "Showing…" line so keyboard and screen reader
  // users start from the top of the new page.
  useEffect(() => {
    if (!focusSummary.current) return;
    focusSummary.current = false;
    summaryRef.current?.focus();
    summaryRef.current?.scrollIntoView({ block: 'nearest' });
  }, [pageData.page]);

  function handleSeatsAdded(updated, added) {
    setData((current) => current.map((event) => (event.id === updated.id ? updated : event)));
    setEventForSeats(null);
    showToast({
      title: `${pluralize(added, 'seat')} added`,
      description: `${updated.name} now has ${number(updated.availableSeats)} of ${number(updated.totalSeats)} seats available.`,
    });
  }

  function handleDeleted(deleted) {
    setData((current) => current.filter((event) => event.id !== deleted.id));
    setEventToDelete(null);
    refreshCities();
    showToast({ title: 'Event deleted', description: `${deleted.name} (${deleted.code}) was removed.` });
  }

  let content;
  if (error && !data) {
    content = <ErrorState title="We couldn’t load events" error={error} onRetry={reload} />;
  } else if (!data) {
    content = <Skeleton className="h-96 rounded-xl" />;
  } else if (events.length === 0) {
    content = (
      <EmptyState
        icon={CalendarPlus}
        title="No events yet"
        description="Events you create appear here, ready to edit, extend or remove."
        action={<Button to="/admin/events/new">Create event</Button>}
      />
    );
  } else if (sorted.length === 0) {
    content = (
      <EmptyState
        icon={SearchX}
        title="No events match"
        description="Try a different name or code, or clear the filters."
        action={
          <Button variant="secondary" onClick={clearFilters}>
            Clear filters
          </Button>
        }
      />
    );
  } else {
    content = (
      <div className="space-y-4">
        <p ref={summaryRef} tabIndex={-1} aria-live="polite" className="text-sm text-muted focus:outline-none">
          Showing {pageData.from}–{pageData.to} of {pluralize(pageData.total, 'event')}
        </p>
        <EventsTable events={pageData.items} returnTo={returnTo} onAddSeats={setEventForSeats} onDelete={setEventToDelete} />
        {pageData.pageCount > 1 && <Pagination page={pageData.page} pageCount={pageData.pageCount} onChange={changePage} />}
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Manage events</h1>
          <p className="mt-1 text-sm text-muted">
            {data ? `${pluralize(events.length, 'event')}, including past events.` : 'Loading events…'}
          </p>
        </div>
        <Button to="/admin/events/new" className="self-start sm:self-auto">
          <Plus aria-hidden="true" className="size-4" />
          Create event
        </Button>
      </div>

      <div className="mt-6 rounded-xl border border-line bg-white p-4">
        <div className="grid grid-cols-1 gap-x-3 gap-y-4 min-[400px]:grid-cols-2 sm:gap-x-4 lg:grid-cols-[minmax(0,1.6fr)_repeat(4,minmax(0,1fr))]">
          <form role="search" onSubmit={submitQuery} className="min-[400px]:col-span-2 lg:col-span-1">
            <label htmlFor="admin-event-search" className="mb-1.5 block text-sm font-medium">
              Search
            </label>
            <div className="relative">
              <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted" />
              <input
                id="admin-event-search"
                type="search"
                value={queryInput}
                onChange={(changeEvent) => handleQueryChange(changeEvent.target.value)}
                placeholder="Event name or code"
                maxLength={100}
                className={`h-11 pr-3 pl-10 ${fieldControl()}`}
              />
            </div>
          </form>
          <SelectField
            id="admin-event-category"
            label="Category"
            value={filters.category}
            onChange={(changeEvent) => updateParams({ category: changeEvent.target.value })}
          >
            <option value="">All categories</option>
            {CATEGORY_NAMES.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </SelectField>
          <TextField
            id="admin-event-from"
            label="From"
            type="date"
            value={filters.from}
            max={filters.to || undefined}
            onChange={(changeEvent) => updateParams({ from: changeEvent.target.value })}
          />
          <TextField
            id="admin-event-to"
            label="To"
            type="date"
            value={filters.to}
            min={filters.from || undefined}
            onChange={(changeEvent) => updateParams({ to: changeEvent.target.value })}
          />
          <SelectField
            id="admin-event-sort"
            label="Sort by"
            value={filters.sort}
            onChange={(changeEvent) => updateParams({ sort: changeEvent.target.value })}
          >
            {ADMIN_SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </SelectField>
        </div>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div role="group" aria-label="Filter by status" className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
            {ADMIN_STATUS_FILTERS.map((option) => {
              const selected = filters.status === option.value;
              return (
                <FilterChip
                  key={option.value}
                  size="sm"
                  selected={selected}
                  onClick={() => updateParams({ status: option.value })}
                >
                  {option.label}
                  <span className={`tabular-nums ${selected ? 'text-neutral-300' : 'text-muted'}`}>{counts[option.value]}</span>
                </FilterChip>
              );
            })}
          </div>
          {hasFilters && (
            <Button variant="ghost" size="sm" onClick={clearFilters} className="self-start sm:self-auto">
              <X aria-hidden="true" className="size-4" />
              Clear filters
            </Button>
          )}
        </div>
      </div>

      <div className="mt-6">{content}</div>

      <AddSeatsDialog event={eventForSeats} onClose={() => setEventForSeats(null)} onAdded={handleSeatsAdded} />
      <DeleteEventDialog event={eventToDelete} onClose={() => setEventToDelete(null)} onDeleted={handleDeleted} />
    </div>
  );
}

import { RotateCw, Ticket } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import BookingCard from '../components/bookings/BookingCard.jsx';
import BookingDetailsDialog from '../components/bookings/BookingDetailsDialog.jsx';
import CancelBookingDialog from '../components/bookings/CancelBookingDialog.jsx';
import SortSelect from '../components/explore/SortSelect.jsx';
import Container from '../components/layout/Container.jsx';
import PageHeader from '../components/layout/PageHeader.jsx';
import Alert from '../components/ui/Alert.jsx';
import Button from '../components/ui/Button.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import ErrorState from '../components/ui/ErrorState.jsx';
import FilterChip from '../components/ui/FilterChip.jsx';
import Skeleton from '../components/ui/Skeleton.jsx';
import useAsync from '../hooks/useAsync.js';
import usePageMeta from '../hooks/usePageMeta.js';
import useToast from '../hooks/useToast.js';
import * as bookingService from '../services/bookingService.js';
import {
  BOOKING_FILTERS,
  BOOKING_SORT_OPTIONS,
  DEFAULT_BOOKING_SORT,
  DEFAULT_FILTER,
  countBookings,
  filterBookings,
  readBookingsState,
  restoredSeatsMessage,
  resultsSummary,
  sortBookings,
} from '../utils/bookingFilters.js';
import { getErrorMessage } from '../utils/errors.js';

const DEFAULTS = { filter: DEFAULT_FILTER, sort: DEFAULT_BOOKING_SORT };

function BookingsSkeleton() {
  return (
    <div className="space-y-4" aria-hidden="true">
      {[0, 1, 2].map((index) => (
        <div key={index} className="flex flex-col gap-5 rounded-xl border border-line bg-white p-5 sm:flex-row">
          <Skeleton className="aspect-[16/9] sm:aspect-[4/3] sm:w-44" />
          <div className="flex-1 space-y-2.5">
            <Skeleton className="h-5 w-24 rounded-full" />
            <Skeleton className="h-5 w-2/3" />
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-4 w-1/2" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function MyBookingsPage() {
  usePageMeta({ title: 'My bookings', noindex: true });
  const showToast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const { filter, sort } = readBookingsState(searchParams);
  // One request for the page; filters, counts and sorting all work on its result.
  const { data, error, isLoading, reload, setData } = useAsync(() => bookingService.listMyBookings(), []);
  // Dialogs keep the booking ID, so they always show the latest data for that booking.
  const [detailsId, setDetailsId] = useState(null);
  const [cancelId, setCancelId] = useState(null);
  const listRef = useRef(null);
  const summaryRef = useRef(null);
  const focusAfterCancel = useRef(null);

  const bookings = data ?? [];
  const counts = countBookings(bookings);
  const visible = sortBookings(filterBookings(bookings, filter), sort);
  const activeFilter = BOOKING_FILTERS.find((option) => option.value === filter);
  const sortLabel = BOOKING_SORT_OPTIONS.find((option) => option.value === sort).label;
  const findBooking = (id) => (id ? (bookings.find((booking) => booking.id === id) ?? null) : null);

  function updateParams(changes) {
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current);
        for (const [key, value] of Object.entries(changes)) {
          if (value && value !== DEFAULTS[key]) next.set(key, value);
          else next.delete(key);
        }
        return next;
      },
      { replace: true },
    );
  }

  function handleCancelled(cancelled) {
    setData((current) => current.map((booking) => (booking.id === cancelled.id ? cancelled : booking)));
    setCancelId(null);
    focusAfterCancel.current = cancelled.id;
    showToast({ title: 'Booking cancelled', description: restoredSeatsMessage(cancelled) });
  }

  // The Cancel button disappears once a booking is cancelled, so focus would fall back to the
  // page. Move it to the booking's "View details" button, or to the results line if the active
  // filter no longer shows that booking.
  useEffect(() => {
    const id = focusAfterCancel.current;
    if (!id || cancelId) return;
    focusAfterCancel.current = null;
    const card = [...(listRef.current?.querySelectorAll('[data-booking-id]') ?? [])].find(
      (element) => element.dataset.bookingId === id,
    );
    (card?.querySelector('[data-booking-action="details"]') ?? summaryRef.current)?.focus();
  }, [cancelId, data]);

  let content;
  if (error && !data) {
    content = <ErrorState title="We couldn’t load your bookings" error={error} onRetry={reload} />;
  } else if (!data) {
    content = <BookingsSkeleton />;
  } else if (bookings.length === 0) {
    content = (
      <EmptyState
        icon={Ticket}
        title="No bookings yet"
        description="When you book tickets, they will appear here with everything you need for the day."
        action={<Button to="/events">Explore events</Button>}
      />
    );
  } else if (visible.length === 0) {
    content = (
      <EmptyState
        icon={Ticket}
        title={`No ${activeFilter.noun} bookings`}
        description={activeFilter.empty}
        action={
          <Button variant="secondary" onClick={() => updateParams({ filter: DEFAULT_FILTER })}>
            Show all bookings
          </Button>
        }
      />
    );
  } else {
    content = (
      <ul ref={listRef} className="space-y-4">
        {visible.map((booking) => (
          <li key={booking.id}>
            <BookingCard
              booking={booking}
              onViewDetails={() => setDetailsId(booking.id)}
              onCancel={() => setCancelId(booking.id)}
            />
          </li>
        ))}
      </ul>
    );
  }

  return (
    <Container className="py-8 sm:py-10">
      <PageHeader title="My bookings" description="Every ticket you have booked on Gather, with its current status." />

      {bookings.length > 0 && (
        <>
          <div className="mt-8 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div role="group" aria-label="Filter bookings" className="flex min-w-0 gap-2 overflow-x-auto pb-1 scrollbar-none">
              {BOOKING_FILTERS.map((option) => (
                <FilterChip
                  key={option.value}
                  selected={filter === option.value}
                  onClick={() => updateParams({ filter: option.value })}
                >
                  {option.label}
                  <span className={filter === option.value ? 'text-neutral-300' : 'text-muted'}>
                    {counts[option.value]}
                  </span>
                </FilterChip>
              ))}
            </div>
            <SortSelect
              value={sort}
              options={BOOKING_SORT_OPTIONS}
              onChange={(value) => updateParams({ sort: value })}
              className="shrink-0"
            />
          </div>

          <p ref={summaryRef} tabIndex={-1} role="status" className="mt-4 text-sm text-muted focus:outline-none">
            {resultsSummary(filter, visible.length)} · {sortLabel.toLowerCase()}
          </p>
        </>
      )}

      {error && data && (
        <Alert className="mt-4" title="We couldn’t refresh your bookings">
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
            {getErrorMessage(error)}
            <button type="button" onClick={reload} className="inline-flex items-center gap-1 font-medium text-ink underline underline-offset-4">
              <RotateCw aria-hidden="true" className="size-3.5" />
              Try again
            </button>
          </span>
        </Alert>
      )}

      <div
        className={`mt-4 transition-opacity ${isLoading && data ? 'opacity-60' : ''}`}
        aria-busy={isLoading || undefined}
      >
        {content}
      </div>

      <BookingDetailsDialog
        booking={findBooking(detailsId)}
        onClose={() => setDetailsId(null)}
        onCancel={(booking) => {
          setDetailsId(null);
          setCancelId(booking.id);
        }}
      />
      <CancelBookingDialog
        booking={findBooking(cancelId)}
        onClose={() => setCancelId(null)}
        onCancelled={handleCancelled}
        onRejected={reload}
      />
    </Container>
  );
}

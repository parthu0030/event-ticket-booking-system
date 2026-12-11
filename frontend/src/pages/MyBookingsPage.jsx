import { Ticket } from 'lucide-react';
import { useState } from 'react';
import BookingCard from '../components/bookings/BookingCard.jsx';
import BookingDetailsDialog from '../components/bookings/BookingDetailsDialog.jsx';
import CancelBookingDialog from '../components/bookings/CancelBookingDialog.jsx';
import Container from '../components/layout/Container.jsx';
import PageHeader from '../components/layout/PageHeader.jsx';
import Button from '../components/ui/Button.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import ErrorState from '../components/ui/ErrorState.jsx';
import FilterChip from '../components/ui/FilterChip.jsx';
import Skeleton from '../components/ui/Skeleton.jsx';
import useAsync from '../hooks/useAsync.js';
import useDocumentTitle from '../hooks/useDocumentTitle.js';
import useToast from '../hooks/useToast.js';
import * as bookingService from '../services/bookingService.js';

const isUpcoming = (booking) => new Date(booking.event.date) > new Date();

const TABS = [
  { value: 'all', label: 'All', matches: () => true, empty: 'You have not booked any events yet.' },
  {
    value: 'upcoming',
    label: 'Upcoming',
    matches: (booking) => booking.status === 'CONFIRMED' && isUpcoming(booking),
    empty: 'You have no upcoming bookings.',
  },
  {
    value: 'past',
    label: 'Past',
    matches: (booking) => booking.status === 'CONFIRMED' && !isUpcoming(booking),
    empty: 'Bookings for events that have taken place appear here.',
  },
  {
    value: 'cancelled',
    label: 'Cancelled',
    matches: (booking) => booking.status === 'CANCELLED',
    empty: 'You have not cancelled any bookings.',
  },
];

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
  useDocumentTitle('My bookings');
  const showToast = useToast();
  const { data, error, isLoading, reload, setData } = useAsync(() => bookingService.listMyBookings(), []);
  const [tab, setTab] = useState('all');
  const [detailsBooking, setDetailsBooking] = useState(null);
  const [bookingToCancel, setBookingToCancel] = useState(null);

  const bookings = data ?? [];
  const activeTab = TABS.find((option) => option.value === tab);
  const visible = bookings.filter(activeTab.matches);

  function handleCancelled(cancelled) {
    setData((current) => current.map((booking) => (booking.id === cancelled.id ? cancelled : booking)));
    setBookingToCancel(null);
    showToast({ title: 'Booking cancelled', description: `Your seats for ${cancelled.event.name} have been released.` });
  }

  let content;
  if (error && !data) content = <ErrorState title="We couldn’t load your bookings" error={error} onRetry={reload} />;
  else if (isLoading && !data) content = <BookingsSkeleton />;
  else if (bookings.length === 0) {
    content = (
      <EmptyState
        icon={Ticket}
        title="No bookings yet"
        description="When you book tickets, they will appear here with everything you need for the day."
        action={<Button to="/events">Explore events</Button>}
      />
    );
  } else if (visible.length === 0) {
    content = <EmptyState icon={Ticket} title={`No ${activeTab.label.toLowerCase()} bookings`} description={activeTab.empty} />;
  } else {
    content = (
      <div className="space-y-4">
        {visible.map((booking) => (
          <BookingCard key={booking.id} booking={booking} onViewDetails={setDetailsBooking} onCancel={setBookingToCancel} />
        ))}
      </div>
    );
  }

  return (
    <Container className="py-8 sm:py-10">
      <PageHeader title="My bookings" description="Tickets you have booked, newest first." />

      {bookings.length > 0 && (
        <div role="group" aria-label="Filter bookings" className="mt-8 flex gap-2 overflow-x-auto pb-1 scrollbar-none">
          {TABS.map((option) => (
            <FilterChip key={option.value} selected={tab === option.value} onClick={() => setTab(option.value)}>
              {option.label}
              <span className={tab === option.value ? 'text-neutral-300' : 'text-muted'}>
                {bookings.filter(option.matches).length}
              </span>
            </FilterChip>
          ))}
        </div>
      )}

      <div className="mt-6">{content}</div>

      <BookingDetailsDialog
        booking={detailsBooking}
        onClose={() => setDetailsBooking(null)}
        onCancel={(booking) => {
          setDetailsBooking(null);
          setBookingToCancel(booking);
        }}
      />
      <CancelBookingDialog booking={bookingToCancel} onClose={() => setBookingToCancel(null)} onCancelled={handleCancelled} />
    </Container>
  );
}

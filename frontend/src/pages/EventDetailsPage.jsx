import { CalendarX2, ChevronDown, Pencil, Ticket } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router';
import AvailabilityMeter from '../components/events/AvailabilityMeter.jsx';
import BookingConfirmationDialog from '../components/events/BookingConfirmationDialog.jsx';
import BookingPanel from '../components/events/BookingPanel.jsx';
import CategoryIcon from '../components/events/CategoryIcon.jsx';
import { getBookingState } from '../components/events/bookingState.js';
import EventImage from '../components/events/EventImage.jsx';
import EventInfoCard from '../components/events/EventInfoCard.jsx';
import EventStatusBadge from '../components/events/EventStatusBadge.jsx';
import MobileBookingBar from '../components/events/MobileBookingBar.jsx';
import BackLink from '../components/layout/BackLink.jsx';
import Container from '../components/layout/Container.jsx';
import Badge from '../components/ui/Badge.jsx';
import Button from '../components/ui/Button.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import ErrorState from '../components/ui/ErrorState.jsx';
import Skeleton from '../components/ui/Skeleton.jsx';
import useAsync from '../hooks/useAsync.js';
import useAuth from '../hooks/useAuth.js';
import usePageMeta, { SITE_URL } from '../hooks/usePageMeta.js';
import useToast from '../hooks/useToast.js';
import * as bookingService from '../services/bookingService.js';
import * as eventService from '../services/eventService.js';
import { loginRedirectState, readResumeBooking } from '../utils/authRedirect.js';
import { getErrorMessage } from '../utils/errors.js';
import { MAX_TICKETS_PER_BOOKING } from '../utils/events.js';
import { formatFullDate, formatPrice, formatTime, pluralize } from '../utils/format.js';
import { eventDescription, eventJsonLd } from '../utils/seo.js';

const LONG_DESCRIPTION = 420;

function DetailsSkeleton() {
  return (
    <Container className="py-8 sm:py-10">
      {/* Marks the page as loading, for assistive technology and for ScrollManager. */}
      <div aria-busy="true" className="sr-only">
        Loading event
      </div>
      <Skeleton className="h-4 w-24" />
      <Skeleton className="mt-6 h-10 w-3/4 max-w-xl" />
      <Skeleton className="mt-3 h-5 w-64" />
      <Skeleton className="mt-8 aspect-[4/3] w-full rounded-2xl sm:aspect-[2/1] lg:aspect-[21/9]" />
      <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-3">
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-2/3" />
        </div>
        <Skeleton className="hidden h-72 rounded-2xl lg:block" />
      </div>
    </Container>
  );
}

function About({ description }) {
  const [expanded, setExpanded] = useState(false);
  const isLong = description.length > LONG_DESCRIPTION;

  return (
    <section aria-labelledby="about-title">
      <h2 id="about-title" className="text-2xl font-bold tracking-tight">
        About
      </h2>
      <p
        className={`mt-4 text-base leading-relaxed whitespace-pre-line text-neutral-600 ${isLong && !expanded ? 'line-clamp-5' : ''}`}
      >
        {description}
      </p>
      {isLong && (
        <button
          type="button"
          onClick={() => setExpanded((current) => !current)}
          aria-expanded={expanded}
          className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold hover:text-accent"
        >
          {expanded ? 'Show less' : 'Read more'}
          <ChevronDown aria-hidden="true" className={`size-4 transition-transform ${expanded ? 'rotate-180' : ''}`} />
        </button>
      )}
    </section>
  );
}

function DetailRow({ label, children }) {
  return (
    <div className="grid gap-1 py-3.5 sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-6">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="text-sm">{children}</dd>
    </div>
  );
}

export default function EventDetailsPage() {
  const { eventId } = useParams();
  const { status, isAdmin } = useAuth();
  const isAuthenticated = status === 'authenticated';
  const isCheckingSession = status === 'loading';
  const navigate = useNavigate();
  const location = useLocation();
  const showToast = useToast();
  const { data: event, error, isLoading, reload } = useAsync(() => eventService.getEvent(eventId), [eventId]);
  // After "Log in to book", login brings the visitor back here with the quantity they chose.
  // It is only restored: the booking waits until they select Book tickets again.
  const [quantity, setQuantity] = useState(() => readResumeBooking(location.state)?.quantity ?? 1);
  const [showResumeNotice, setShowResumeNotice] = useState(() => Boolean(readResumeBooking(location.state)));
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState(null);
  const [confirmedBooking, setConfirmedBooking] = useState(null);
  const notFound = error?.response?.status === 404;
  usePageMeta(
    event
      ? { title: event.name, description: eventDescription(event), image: event.imageUrl, jsonLd: eventJsonLd(event, SITE_URL) }
      : { title: notFound ? 'Event not found' : error ? 'Event' : 'Loading event', noindex: Boolean(error) },
  );

  // Drop the returned state once read, so a reload does not show the notice again.
  const hasResumeState = Boolean(location.state?.resumeBooking);
  useEffect(() => {
    if (hasResumeState) navigate(location.pathname, { replace: true, state: null });
  }, [hasResumeState, location.pathname, navigate]);

  if (isLoading && !event) return <DetailsSkeleton />;

  if (error && !event) {
    return (
      <Container className="py-16">
        {notFound ? (
          <EmptyState
            icon={CalendarX2}
            title="Event not found"
            description="This event may have been removed, or the link is incorrect."
            action={<Button to="/events">Explore events</Button>}
            headingLevel={1}
          />
        ) : (
          <ErrorState title="We couldn’t load this event" error={error} onRetry={reload} />
        )}
      </Container>
    );
  }

  const { canBook, maxQuantity } = getBookingState(event);
  // Availability can drop after a reload; never ask for more than the limit.
  const ticketCount = canBook ? Math.min(quantity, maxQuantity) : 1;

  function changeQuantity(next) {
    setBookingError(null);
    setQuantity(Math.max(1, Math.min(next, maxQuantity)));
  }

  // Log in (or register), then come back here with the same quantity selected.
  function goToLogin() {
    navigate('/login', { state: loginRedirectState(location, { resumeBooking: { quantity: ticketCount } }) });
  }

  async function handleBook() {
    if (isCheckingSession) return;
    if (!isAuthenticated) {
      goToLogin();
      return;
    }
    setShowResumeNotice(false);
    setIsSubmitting(true);
    setBookingError(null);
    try {
      const booking = await bookingService.bookTickets(event.id, ticketCount);
      setConfirmedBooking(booking);
      setQuantity(1);
      reload();
    } catch (requestError) {
      // The session ended (the auth provider has already said so): log in again, then return.
      if (requestError.response?.status === 401) {
        goToLogin();
        return;
      }
      setBookingError(getErrorMessage(requestError));
      // Seats may have sold, or the event may have started, since the page loaded.
      if (requestError.response?.status === 409 || requestError.response?.status === 400) reload();
      if (!requestError.response || requestError.response.status >= 500) {
        showToast({ title: 'Booking failed', description: getErrorMessage(requestError), tone: 'error' });
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  const bookingProps = {
    event,
    quantity: ticketCount,
    onQuantityChange: changeQuantity,
    onBook: handleBook,
    isSubmitting,
    error: bookingError,
    isAuthenticated,
    isCheckingSession,
    showResumeNotice: showResumeNotice && isAuthenticated,
  };

  return (
    <div>
      <Container className="py-6 sm:py-10">
        <div className="flex items-center justify-between gap-4">
          <BackLink to="/events">All events</BackLink>
          {isAdmin && (
            <Button to={`/admin/events/${event.id}/edit`} variant="secondary" size="sm">
              <Pencil aria-hidden="true" className="size-4" />
              Edit event
            </Button>
          )}
        </div>

        <header className="mt-5 animate-fade-up">
          <div className="flex flex-wrap items-center gap-2">
            <Badge>
              <CategoryIcon category={event.category} aria-hidden="true" className="size-3.5" strokeWidth={2} />
              {event.category}
            </Badge>
            <EventStatusBadge event={event} />
          </div>
          <h1 className="mt-3 text-3xl leading-tight font-bold tracking-tight text-balance sm:text-4xl lg:text-[44px]">
            {event.name}
          </h1>
          <p className="mt-2 text-base font-semibold text-accent sm:text-lg">
            {formatFullDate(event.date)} · {formatTime(event.date)}
          </p>
        </header>

        {/* The photo settles into its frame: it scales down inside a clipped, rounded box. */}
        <div className="mt-6 animate-fade-in overflow-hidden rounded-2xl [animation-delay:60ms]">
          <EventImage
            src={event.imageUrl}
            alt={event.name}
            category={event.category}
            width={1800}
            sizes="(min-width: 1280px) 1216px, 100vw"
            priority
            className="aspect-[4/3] w-full animate-image-in sm:aspect-[2/1] lg:aspect-[21/9]"
          />
        </div>

        <div className="mt-8 grid gap-10 lg:mt-10 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-14">
          <div className="min-w-0 animate-rise space-y-10 [animation-delay:160ms]">
            <EventInfoCard event={event} className="lg:hidden" />

            <About description={event.description} />

            <section aria-labelledby="details-title">
              <h2 id="details-title" className="text-2xl font-bold tracking-tight">
                Event details
              </h2>
              <dl className="mt-3 divide-y divide-line border-y border-line">
                <DetailRow label="Date">{formatFullDate(event.date)}</DetailRow>
                <DetailRow label="Time">{formatTime(event.date)}</DetailRow>
                <DetailRow label="Venue">
                  <span className="font-medium">{event.venue}</span>
                  <span className="mt-0.5 block text-muted">
                    {event.address}, {event.city}
                  </span>
                </DetailRow>
                <DetailRow label="Organizer">{event.organizer}</DetailRow>
                <DetailRow label="Category">{event.category}</DetailRow>
              </dl>
            </section>

            <section aria-labelledby="tickets-title">
              <h2 id="tickets-title" className="text-2xl font-bold tracking-tight">
                Tickets
              </h2>
              <div className="mt-4 rounded-2xl border border-line bg-white p-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex gap-3">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-subtle">
                      <Ticket aria-hidden="true" className="size-5" strokeWidth={1.75} />
                    </span>
                    <div>
                      <p className="font-semibold">Standard admission</p>
                      <p className="mt-0.5 text-sm text-muted">
                        Entry for one person. Up to {pluralize(MAX_TICKETS_PER_BOOKING, 'ticket')} per booking.
                      </p>
                    </div>
                  </div>
                  <p className="shrink-0 text-lg font-semibold">{formatPrice(event.priceInPaise)}</p>
                </div>
                <AvailabilityMeter event={event} className="mt-5 border-t border-line pt-5" />
                <p className="mt-4 text-xs leading-relaxed text-muted lg:hidden">
                  No payment is collected. Your seats are reserved as soon as you book, and you can cancel any time before
                  the event.
                </p>
              </div>
            </section>
          </div>

          <aside className="hidden animate-rise [animation-delay:240ms] lg:block">
            <div className="sticky top-32 space-y-4">
              <BookingPanel {...bookingProps} />
              <EventInfoCard event={event} />
            </div>
          </aside>
        </div>
      </Container>

      <MobileBookingBar {...bookingProps} />
      <BookingConfirmationDialog
        booking={confirmedBooking}
        onClose={() => setConfirmedBooking(null)}
      />
    </div>
  );
}

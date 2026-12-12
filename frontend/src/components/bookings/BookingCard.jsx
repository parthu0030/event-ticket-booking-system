import { Link } from 'react-router';
import useReveal from '../../hooks/useReveal.js';
import { isPastEvent } from '../../utils/events.js';
import { formatAmount, formatDayAndTime, formatShortDate, pluralize } from '../../utils/format.js';
import EventImage from '../events/EventImage.jsx';
import Badge from '../ui/Badge.jsx';
import Button from '../ui/Button.jsx';
import { canCancelBooking } from './bookingRules.js';
import BookingStatusBadge from './BookingStatusBadge.jsx';

export default function BookingCard({ booking, onViewDetails, onCancel }) {
  const { event } = booking;
  const eventEnded = isPastEvent(event);
  const cancelled = booking.status === 'CANCELLED';
  const revealRef = useReveal();

  return (
    <article
      ref={revealRef}
      data-reveal=""
      data-booking-id={booking.id}
      className="flex flex-col gap-5 rounded-xl border border-line bg-white p-4 transition-[border-color,box-shadow] hover:border-neutral-300 hover:shadow-card sm:flex-row sm:p-5"
    >
      <Link
        to={`/events/${event.id}`}
        className="group block aspect-[16/9] shrink-0 overflow-hidden rounded-lg bg-subtle sm:aspect-[4/3] sm:w-44"
        tabIndex={-1}
        aria-hidden="true"
      >
        <EventImage
          src={event.imageUrl}
          alt=""
          category={event.category}
          width={500}
          className={`size-full group-hover:scale-[1.04] ${cancelled ? 'grayscale' : ''}`}
        />
      </Link>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <BookingStatusBadge status={booking.status} />
          {eventEnded && !cancelled && <Badge>Event ended</Badge>}
        </div>
        <p className="mt-2.5 text-xs font-medium text-muted">{event.category}</p>
        <h2 className="mt-0.5 text-lg leading-snug font-semibold break-words">
          <Link to={`/events/${event.id}`} className="hover:underline hover:underline-offset-4">
            {event.name}
          </Link>
        </h2>
        <p className="mt-1 text-sm">{formatDayAndTime(event.date)}</p>
        <p className="text-sm text-muted">
          {event.venue}, {event.city}
        </p>

        <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 text-sm sm:grid-cols-4">
          <div>
            <dt className="text-xs text-muted">Tickets</dt>
            <dd className="mt-0.5 font-medium">{pluralize(booking.quantity, 'ticket')}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted">Total</dt>
            <dd className="mt-0.5 font-medium">{formatAmount(booking.totalPriceInPaise)}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted">Booked on</dt>
            <dd className="mt-0.5">{formatShortDate(booking.createdAt)}</dd>
          </div>
          <div className="min-w-0">
            <dt className="text-xs text-muted">Booking ID</dt>
            <dd className="mt-0.5 truncate font-mono text-xs leading-5" title={booking.id}>
              {booking.id}
            </dd>
          </div>
        </dl>
      </div>

      <div className="flex gap-2 sm:w-40 sm:flex-col">
        <Button
          variant="secondary"
          size="sm"
          className="flex-1 sm:flex-none"
          onClick={() => onViewDetails(booking)}
          data-booking-action="details"
          aria-label={`View details of booking for ${event.name}`}
        >
          View details
        </Button>
        {canCancelBooking(booking) && (
          <Button
            variant="danger"
            size="sm"
            className="flex-1 sm:flex-none"
            onClick={() => onCancel(booking)}
            aria-label={`Cancel booking for ${event.name}`}
          >
            Cancel booking
          </Button>
        )}
      </div>
    </article>
  );
}

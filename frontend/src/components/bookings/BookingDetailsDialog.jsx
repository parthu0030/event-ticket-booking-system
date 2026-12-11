import { isPastEvent } from '../../utils/events.js';
import { formatAmount, formatDateTime, formatFullDate, formatPrice, formatTime, pluralize } from '../../utils/format.js';
import EventImage from '../events/EventImage.jsx';
import Alert from '../ui/Alert.jsx';
import Button from '../ui/Button.jsx';
import Dialog from '../ui/Dialog.jsx';
import { canCancelBooking } from './bookingRules.js';
import BookingStatusBadge from './BookingStatusBadge.jsx';

function Row({ label, children }) {
  return (
    <div className="flex justify-between gap-6 py-2.5">
      <dt className="shrink-0 text-muted">{label}</dt>
      <dd className="min-w-0 text-right">{children}</dd>
    </div>
  );
}

function StatusMessage({ booking }) {
  const seats = pluralize(booking.quantity, 'seat');

  if (booking.status === 'CANCELLED') {
    return (
      <Alert tone="info" title="This booking was cancelled">
        The {seats} went back on sale for other people to book.
      </Alert>
    );
  }
  if (isPastEvent(booking.event)) {
    return (
      <Alert tone="info" title="This event has taken place">
        Your booking was confirmed. Bookings can’t be changed or cancelled once an event starts.
      </Alert>
    );
  }
  return (
    <Alert tone="success" title="Your booking is confirmed">
      Your {seats} {booking.quantity === 1 ? 'is' : 'are'} reserved. You can cancel any time before the event starts.
    </Alert>
  );
}

export default function BookingDetailsDialog({ booking, onClose, onCancel }) {
  const event = booking?.event;

  return (
    <Dialog open={Boolean(booking)} onClose={onClose} title="Booking details" size="md">
      {booking && (
        <>
          <div className="flex gap-4">
            <div className="aspect-[4/3] w-24 shrink-0 overflow-hidden rounded-lg bg-subtle sm:w-28">
              <EventImage
                src={event.imageUrl}
                alt=""
                category={event.category}
                width={300}
                className={`size-full ${booking.status === 'CANCELLED' ? 'grayscale' : ''}`}
              />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-muted">{event.category}</p>
              <p className="mt-0.5 leading-snug font-semibold">{event.name}</p>
              <div className="mt-2">
                <BookingStatusBadge status={booking.status} />
              </div>
            </div>
          </div>

          <div className="mt-4">
            <StatusMessage booking={booking} />
          </div>

          <dl className="mt-2 divide-y divide-line text-sm">
            <Row label="Booking ID">
              <span className="font-mono text-xs break-all">{booking.id}</span>
            </Row>
            <Row label="Date">{formatFullDate(event.date)}</Row>
            <Row label="Time">{formatTime(event.date)}</Row>
            <Row label="Venue">
              {event.venue}
              <span className="block text-muted">
                {event.address}, {event.city}
              </span>
            </Row>
            <Row label="Tickets">{pluralize(booking.quantity, 'ticket')}</Row>
            <Row label="Price per ticket">{formatPrice(booking.unitPriceInPaise)}</Row>
            <Row label="Total">
              <span className="font-semibold">{formatAmount(booking.totalPriceInPaise)}</span>
            </Row>
            <Row label="Booked on">{formatDateTime(booking.createdAt)}</Row>
            {booking.cancelledAt && <Row label="Cancelled on">{formatDateTime(booking.cancelledAt)}</Row>}
          </dl>
          <p className="mt-1 text-xs text-muted">The price and total were fixed when you booked and do not change if the event’s price changes.</p>

          <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button to={`/events/${event.id}`} variant="secondary">
              View event
            </Button>
            {canCancelBooking(booking) && (
              <Button variant="danger" onClick={() => onCancel(booking)}>
                Cancel booking
              </Button>
            )}
          </div>
        </>
      )}
    </Dialog>
  );
}

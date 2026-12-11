import { formatAmount, formatFullDate, formatPrice, formatShortDate, formatTime, pluralize } from '../../utils/format.js';
import Button from '../ui/Button.jsx';
import Dialog from '../ui/Dialog.jsx';
import { canCancelBooking } from './bookingRules.js';
import BookingStatusBadge from './BookingStatusBadge.jsx';

function Row({ label, children }) {
  return (
    <div className="flex justify-between gap-6 py-2.5">
      <dt className="shrink-0 text-muted">{label}</dt>
      <dd className="text-right">{children}</dd>
    </div>
  );
}

export default function BookingDetailsDialog({ booking, onClose, onCancel }) {
  return (
    <Dialog open={Boolean(booking)} onClose={onClose} title="Booking details" size="md">
      {booking && (
        <>
          <div className="flex items-center justify-between gap-3">
            <p className="font-semibold">{booking.event.name}</p>
            <BookingStatusBadge status={booking.status} />
          </div>
          <dl className="mt-3 divide-y divide-line text-sm">
            <Row label="Booking ID">
              <span className="font-mono text-xs break-all">{booking.id}</span>
            </Row>
            <Row label="Date">{formatFullDate(booking.event.date)}</Row>
            <Row label="Time">{formatTime(booking.event.date)}</Row>
            <Row label="Venue">
              {booking.event.venue}
              <span className="block text-muted">
                {booking.event.address}, {booking.event.city}
              </span>
            </Row>
            <Row label="Tickets">{pluralize(booking.quantity, 'ticket')}</Row>
            <Row label="Price per ticket">{formatPrice(booking.unitPriceInPaise)}</Row>
            <Row label="Total">
              <span className="font-semibold">{formatAmount(booking.totalPriceInPaise)}</span>
            </Row>
            <Row label="Booked on">{formatShortDate(booking.createdAt)}</Row>
            {booking.cancelledAt && <Row label="Cancelled on">{formatShortDate(booking.cancelledAt)}</Row>}
          </dl>
          <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button to={`/events/${booking.event.id}`} variant="secondary">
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

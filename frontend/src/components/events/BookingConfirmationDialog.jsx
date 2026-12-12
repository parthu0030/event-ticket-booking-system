import { CircleCheck } from 'lucide-react';
import { formatAmount, formatDayAndTime, pluralize } from '../../utils/format.js';
import Button from '../ui/Button.jsx';
import Dialog from '../ui/Dialog.jsx';

// Shows the booking exactly as returned by the API after a successful booking.
export default function BookingConfirmationDialog({ booking, onClose }) {
  return (
    <Dialog open={Boolean(booking)} onClose={onClose} title="Booking confirmed" size="sm">
      {booking && (
        <>
          <div className="flex animate-rise items-center gap-3 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800">
            <CircleCheck aria-hidden="true" className="size-5 shrink-0 animate-pop text-emerald-600 [animation-delay:140ms]" />
            Your seats are reserved. You can find this booking under My bookings.
          </div>
          <dl className="mt-5 animate-rise space-y-3 text-sm [animation-delay:90ms]">
            <div className="flex justify-between gap-4">
              <dt className="text-muted">Event</dt>
              <dd className="text-right font-medium">{booking.event.name}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted">When</dt>
              <dd className="text-right">{formatDayAndTime(booking.event.date)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted">Tickets</dt>
              <dd>{pluralize(booking.quantity, 'ticket')}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted">Total</dt>
              <dd className="font-semibold">{formatAmount(booking.totalPriceInPaise)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted">Booking ID</dt>
              <dd className="font-mono text-xs break-all">{booking.id}</dd>
            </div>
          </dl>
          <div className="mt-6 grid gap-2 sm:grid-cols-2">
            <Button variant="secondary" onClick={onClose}>
              Done
            </Button>
            <Button to="/my-bookings">View my bookings</Button>
          </div>
        </>
      )}
    </Dialog>
  );
}

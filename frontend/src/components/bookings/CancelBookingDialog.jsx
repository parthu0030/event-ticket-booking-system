import { useRef, useState } from 'react';
import * as bookingService from '../../services/bookingService.js';
import { getErrorMessage } from '../../utils/errors.js';
import { formatDayAndTime, pluralize } from '../../utils/format.js';
import Alert from '../ui/Alert.jsx';
import Button from '../ui/Button.jsx';
import Dialog from '../ui/Dialog.jsx';

// The API refused because the booking can no longer be cancelled (already cancelled, the
// event has started, or it is not this user's booking). Retrying would not help.
const FINAL_REFUSALS = [400, 403, 404, 409];

export default function CancelBookingDialog({ booking, onClose, onCancelled, onRejected }) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [refused, setRefused] = useState(false);
  const inFlight = useRef(false);

  function close() {
    if (isSubmitting) return;
    setError(null);
    setRefused(false);
    onClose();
  }

  async function handleConfirm() {
    // A second click before the first answer arrives must not send another request.
    if (inFlight.current) return;
    inFlight.current = true;
    setIsSubmitting(true);
    setError(null);
    try {
      const cancelled = await bookingService.cancelBooking(booking.id);
      onCancelled(cancelled);
    } catch (requestError) {
      // Success is only ever shown from the API's answer; any failure keeps the booking as it was.
      setError(getErrorMessage(requestError));
      if (FINAL_REFUSALS.includes(requestError?.response?.status)) {
        setRefused(true);
        onRejected?.();
      }
    } finally {
      inFlight.current = false;
      setIsSubmitting(false);
    }
  }

  const seats = booking ? pluralize(booking.quantity, 'seat') : '';

  return (
    <Dialog open={Boolean(booking)} onClose={close} title="Cancel this booking?" size="sm">
      {booking && (
        <>
          {!refused && (
            <>
              <p className="text-sm leading-relaxed text-muted">
                You are cancelling {pluralize(booking.quantity, 'ticket')} for{' '}
                <span className="font-medium text-ink">{booking.event.name}</span> on {formatDayAndTime(booking.event.date)}.
              </p>
              <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-muted marker:text-neutral-300">
                <li>
                  Your {seats} {booking.quantity === 1 ? 'goes' : 'go'} back on sale straight away, so other people can book{' '}
                  {booking.quantity === 1 ? 'it' : 'them'}.
                </li>
                <li>The booking stays in My bookings, marked as cancelled.</li>
                <li>No payment was taken, so there is nothing to refund. This cannot be undone.</li>
              </ul>
            </>
          )}
          {error && (
            <Alert className={refused ? '' : 'mt-4'} title={refused ? 'This booking can’t be cancelled' : 'Your booking was not cancelled'}>
              {error}
            </Alert>
          )}
          <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="secondary" onClick={close} disabled={isSubmitting} data-autofocus>
              {refused ? 'Close' : 'Keep booking'}
            </Button>
            {!refused && (
              <Button variant="accent" onClick={handleConfirm} loading={isSubmitting}>
                {error ? 'Try again' : 'Yes, cancel booking'}
              </Button>
            )}
          </div>
        </>
      )}
    </Dialog>
  );
}

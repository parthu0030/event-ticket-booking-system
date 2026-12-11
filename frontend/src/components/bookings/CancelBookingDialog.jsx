import { useState } from 'react';
import * as bookingService from '../../services/bookingService.js';
import { getErrorMessage } from '../../utils/errors.js';
import { formatDayAndTime, pluralize } from '../../utils/format.js';
import Alert from '../ui/Alert.jsx';
import Button from '../ui/Button.jsx';
import Dialog from '../ui/Dialog.jsx';

export default function CancelBookingDialog({ booking, onClose, onCancelled }) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState(null);

  function close() {
    if (isSubmitting) return;
    setError(null);
    onClose();
  }

  async function handleConfirm() {
    setIsSubmitting(true);
    setError(null);
    try {
      const cancelled = await bookingService.cancelBooking(booking.id);
      onCancelled(cancelled);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Dialog open={Boolean(booking)} onClose={close} title="Cancel this booking?" size="sm">
      {booking && (
        <>
          <p className="text-sm leading-relaxed text-muted">
            You are cancelling {pluralize(booking.quantity, 'ticket')} for{' '}
            <span className="font-medium text-ink">{booking.event.name}</span> on {formatDayAndTime(booking.event.date)}.
            The seats will be released to other people, and this cannot be undone.
          </p>
          {error && <Alert className="mt-4">{error}</Alert>}
          <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="secondary" onClick={close} disabled={isSubmitting}>
              Keep booking
            </Button>
            <Button variant="accent" onClick={handleConfirm} loading={isSubmitting}>
              Cancel booking
            </Button>
          </div>
        </>
      )}
    </Dialog>
  );
}

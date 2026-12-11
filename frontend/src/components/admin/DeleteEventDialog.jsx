import { useState } from 'react';
import * as eventService from '../../services/eventService.js';
import { getErrorMessage } from '../../utils/errors.js';
import Alert from '../ui/Alert.jsx';
import Button from '../ui/Button.jsx';
import Dialog from '../ui/Dialog.jsx';

export default function DeleteEventDialog({ event, onClose, onDeleted }) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState(null);

  function close() {
    if (isSubmitting) return;
    setError(null);
    onClose();
  }

  async function handleDelete() {
    setIsSubmitting(true);
    setError(null);
    try {
      await eventService.deleteEvent(event.id);
      onDeleted(event);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Dialog open={Boolean(event)} onClose={close} title="Delete this event?" size="sm">
      {event && (
        <>
          <p className="text-sm leading-relaxed text-muted">
            <span className="font-medium text-ink">{event.name}</span> will be permanently removed. Events that already
            have bookings cannot be deleted, so booking history is never lost.
          </p>
          {error && <Alert className="mt-4">{error}</Alert>}
          <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="secondary" onClick={close} disabled={isSubmitting}>
              Keep event
            </Button>
            <Button variant="accent" onClick={handleDelete} loading={isSubmitting}>
              Delete event
            </Button>
          </div>
        </>
      )}
    </Dialog>
  );
}

import { useEffect, useRef, useState } from 'react';
import * as eventService from '../../services/eventService.js';
import { getErrorMessage } from '../../utils/errors.js';
import { seatsSold } from '../../utils/events.js';
import { formatDateTime, pluralize } from '../../utils/format.js';
import Alert from '../ui/Alert.jsx';
import Button from '../ui/Button.jsx';
import Dialog from '../ui/Dialog.jsx';

// Deletion policy (enforced by the API): an event with any booking, even a cancelled one,
// cannot be deleted, so booking history is never lost. Booked tickets show in the seat
// counts, so that case is explained before asking; cancelled-only bookings are not
// visible here, so the API's 409 answer covers them.
function DeleteEventContent({ event, blocked, refused, onRefused, isSubmitting, setIsSubmitting, onClose, onDeleted }) {
  const [error, setError] = useState(null);
  const inFlight = useRef(false);
  const closeRef = useRef(null);
  const booked = seatsSold(event);

  // The Delete button disappears when the API refuses, so keep focus inside the dialog.
  useEffect(() => {
    if (refused) closeRef.current?.focus();
  }, [refused]);

  async function handleDelete() {
    if (inFlight.current) return;
    inFlight.current = true;
    setIsSubmitting(true);
    setError(null);
    try {
      await eventService.deleteEvent(event.id);
      onDeleted(event);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
      if (requestError?.response?.status === 409) onRefused();
    } finally {
      inFlight.current = false;
      setIsSubmitting(false);
    }
  }

  const details = (
    <dl className="grid gap-2 rounded-xl bg-subtle p-4 text-sm sm:grid-cols-[6rem_minmax(0,1fr)]">
      <dt className="text-muted">Event</dt>
      <dd className="font-medium">{event.name}</dd>
      <dt className="text-muted">Code</dt>
      <dd className="font-mono text-xs leading-5">{event.code}</dd>
      <dt className="text-muted">Date</dt>
      <dd>{formatDateTime(event.date)}</dd>
      <dt className="text-muted">Venue</dt>
      <dd>
        {event.venue}, {event.city}
      </dd>
    </dl>
  );

  if (blocked || refused) {
    return (
      <>
        {details}
        <Alert tone="info" className="mt-4">
          {booked > 0
            ? `${pluralize(booked, 'ticket has', 'tickets have')} been booked for this event. Events with bookings can’t be deleted, so booking history is kept.`
            : error}
        </Alert>
        <p className="mt-3 text-sm leading-relaxed text-muted">You can still edit the event or add seats.</p>
        <div className="mt-6 flex justify-end">
          <Button ref={closeRef} variant="secondary" onClick={onClose} data-autofocus>
            Close
          </Button>
        </div>
      </>
    );
  }

  return (
    <>
      {details}
      <p className="mt-4 text-sm leading-relaxed text-muted">
        The event will be removed from the website and from this list. This can’t be undone. Events with bookings, even
        cancelled ones, can’t be deleted.
      </p>
      {error && <Alert className="mt-4">{error}</Alert>}
      <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onClose} disabled={isSubmitting} data-autofocus>
          Keep event
        </Button>
        <Button variant="accent" onClick={handleDelete} loading={isSubmitting}>
          Delete event
        </Button>
      </div>
    </>
  );
}

export default function DeleteEventDialog({ event, onClose, onDeleted }) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [refusedId, setRefusedId] = useState(null);
  const blocked = event ? seatsSold(event) > 0 : false;
  const refused = Boolean(event) && refusedId === event.id;

  function close() {
    if (!isSubmitting) onClose();
  }

  return (
    <Dialog open={Boolean(event)} onClose={close} title={blocked || refused ? 'This event can’t be deleted' : 'Delete this event?'} size="sm">
      {/* Keyed so an error for one event is not shown for the next. */}
      {event && (
        <DeleteEventContent
          key={event.id}
          event={event}
          blocked={blocked}
          refused={refused}
          onRefused={() => setRefusedId(event.id)}
          isSubmitting={isSubmitting}
          setIsSubmitting={setIsSubmitting}
          onClose={close}
          onDeleted={onDeleted}
        />
      )}
    </Dialog>
  );
}

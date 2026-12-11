import { useRef, useState } from 'react';
import * as eventService from '../../services/eventService.js';
import { getErrorMessage, getFieldErrors } from '../../utils/errors.js';
import Alert from '../ui/Alert.jsx';
import Button from '../ui/Button.jsx';
import Dialog from '../ui/Dialog.jsx';
import TextField from '../ui/TextField.jsx';
import { validateSeatsToAdd } from './eventFormModel.js';

const number = (value) => value.toLocaleString('en-IN');

function AddSeatsForm({ event, isSubmitting, setIsSubmitting, onCancel, onAdded }) {
  const [seats, setSeats] = useState('');
  const [fieldError, setFieldError] = useState(null);
  const [requestError, setRequestError] = useState(null);
  const inFlight = useRef(false); // Blocks a second request before the re-render disables the button.

  const preview = validateSeatsToAdd(seats, event) ? null : Number(seats.trim());

  async function handleSubmit(submitEvent) {
    submitEvent.preventDefault();
    if (inFlight.current) return;
    const problem = validateSeatsToAdd(seats, event);
    setFieldError(problem);
    setRequestError(null);
    if (problem) return;

    inFlight.current = true;
    setIsSubmitting(true);
    const count = Number(seats.trim());
    try {
      const updated = await eventService.addSeats(event.id, count);
      onAdded(updated, count);
    } catch (error) {
      // A rule the API checked (such as the capacity limit) belongs next to the field.
      const serverFieldError = getFieldErrors(error).seats;
      if (serverFieldError) setFieldError(serverFieldError);
      else setRequestError(getErrorMessage(error));
    } finally {
      inFlight.current = false;
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <dl className="grid grid-cols-2 gap-3 rounded-xl bg-subtle p-4 text-sm">
        <div>
          <dt className="text-xs text-muted">Seats available</dt>
          <dd className="mt-0.5 font-semibold tabular-nums">{number(event.availableSeats)}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted">Total seats</dt>
          <dd className="mt-0.5 font-semibold tabular-nums">{number(event.totalSeats)}</dd>
        </div>
      </dl>
      <TextField
        id="add-seats"
        label="Seats to add"
        type="number"
        inputMode="numeric"
        min={1}
        step={1}
        value={seats}
        onChange={(changeEvent) => {
          setSeats(changeEvent.target.value);
          if (fieldError) setFieldError(null);
        }}
        className="mt-5"
        error={fieldError}
        hint={
          preview
            ? `After this: ${number(event.availableSeats + preview)} available of ${number(event.totalSeats + preview)} seats`
            : 'Adds to both the total and the available seats.'
        }
        readOnly={isSubmitting}
        data-autofocus
      />
      {requestError && <Alert className="mt-4">{requestError}</Alert>}
      <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onCancel} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button type="submit" loading={isSubmitting}>
          Add seats
        </Button>
      </div>
    </form>
  );
}

export default function AddSeatsDialog({ event, onClose, onAdded }) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  function close() {
    if (!isSubmitting) onClose();
  }

  return (
    <Dialog
      open={Boolean(event)}
      onClose={close}
      title="Add seats"
      description={event ? `${event.name} · ${event.code}` : undefined}
      size="sm"
    >
      {/* Keyed so the form resets for each event. */}
      {event && (
        <AddSeatsForm
          key={event.id}
          event={event}
          isSubmitting={isSubmitting}
          setIsSubmitting={setIsSubmitting}
          onCancel={close}
          onAdded={onAdded}
        />
      )}
    </Dialog>
  );
}

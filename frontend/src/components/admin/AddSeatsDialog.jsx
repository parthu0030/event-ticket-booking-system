import { useState } from 'react';
import * as eventService from '../../services/eventService.js';
import { getErrorMessage } from '../../utils/errors.js';
import Alert from '../ui/Alert.jsx';
import Button from '../ui/Button.jsx';
import Dialog from '../ui/Dialog.jsx';
import TextField from '../ui/TextField.jsx';

const MAX_SEATS = 100_000;

function AddSeatsForm({ event, onCancel, onAdded }) {
  const [seats, setSeats] = useState('');
  const [error, setError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const count = Number(seats);
  const valid = seats !== '' && Number.isInteger(count) && count >= 1 && count <= MAX_SEATS;

  async function handleSubmit(submitEvent) {
    submitEvent.preventDefault();
    if (!valid) {
      setError(`Enter a whole number between 1 and ${MAX_SEATS.toLocaleString('en-IN')}.`);
      return;
    }
    setIsSubmitting(true);
    setError(null);
    try {
      onAdded(await eventService.addSeats(event.id, count), count);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <p className="text-sm text-muted">
        {event.name} currently has {event.availableSeats.toLocaleString('en-IN')} of{' '}
        {event.totalSeats.toLocaleString('en-IN')} seats available.
      </p>
      <TextField
        id="add-seats"
        label="Seats to add"
        type="number"
        inputMode="numeric"
        min={1}
        max={MAX_SEATS}
        step={1}
        value={seats}
        onChange={(changeEvent) => setSeats(changeEvent.target.value)}
        className="mt-4"
        hint={valid ? `New capacity: ${(event.totalSeats + count).toLocaleString('en-IN')} seats` : undefined}
        data-autofocus
      />
      {error && <Alert className="mt-4">{error}</Alert>}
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
  return (
    <Dialog open={Boolean(event)} onClose={onClose} title="Add seats" size="sm">
      {/* Keyed so the form resets for each event. */}
      {event && <AddSeatsForm key={event.id} event={event} onCancel={onClose} onAdded={onAdded} />}
    </Dialog>
  );
}

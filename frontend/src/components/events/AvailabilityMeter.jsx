import { isSellingFast } from '../../utils/events.js';

export default function AvailabilityMeter({ event, showLabel = true, className = '' }) {
  const { availableSeats, totalSeats } = event;
  const percentAvailable = totalSeats > 0 ? Math.round((availableSeats / totalSeats) * 100) : 0;
  let barColour = 'bg-ink';
  if (availableSeats === 0) barColour = 'bg-neutral-300';
  else if (isSellingFast(event)) barColour = 'bg-accent';

  return (
    <div className={className}>
      <div
        className="h-1.5 overflow-hidden rounded-full bg-subtle"
        role="meter"
        aria-label="Seats available"
        aria-valuemin={0}
        aria-valuemax={totalSeats}
        aria-valuenow={availableSeats}
      >
        <div className={`h-full rounded-full ${barColour}`} style={{ width: `${percentAvailable}%` }} />
      </div>
      {showLabel && (
        <p className="mt-2 text-sm text-muted">
          <span className="font-medium text-ink">{availableSeats.toLocaleString('en-IN')}</span> of{' '}
          {totalSeats.toLocaleString('en-IN')} seats available
        </p>
      )}
    </div>
  );
}

import { Link } from 'react-router';
import { isPastEvent } from '../../utils/events.js';
import { formatDayAndTime, formatPrice } from '../../utils/format.js';
import EventImage from './EventImage.jsx';
import EventStatusBadge from './EventStatusBadge.jsx';

// Portrait card: photo on top, then date, name, venue and price.
export default function EventCard({ event, className = '' }) {
  const ended = isPastEvent(event);

  return (
    <Link
      to={`/events/${event.id}`}
      className={`group flex flex-col overflow-hidden rounded-2xl border border-line bg-white transition-colors hover:border-neutral-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${className}`}
    >
      <div className="relative aspect-[4/5] overflow-hidden bg-subtle">
        <EventImage
          src={event.imageUrl}
          alt={event.name}
          category={event.category}
          width={900}
          className={`size-full transition-transform duration-500 group-hover:scale-[1.03] ${ended ? 'grayscale' : ''}`}
        />
        <EventStatusBadge event={event} className="absolute top-3 left-3" />
      </div>

      <div className="flex flex-1 flex-col p-3 sm:p-4">
        <p className={`text-xs font-medium sm:text-sm ${ended ? 'text-muted' : 'text-accent'}`}>
          {formatDayAndTime(event.date)}
        </p>
        <h3 className="mt-1 line-clamp-2 text-sm leading-snug font-semibold sm:text-base">{event.name}</h3>
        <p className="mt-1 truncate text-xs text-muted sm:text-sm">
          {event.venue}, {event.city}
        </p>
        <p className="mt-auto pt-2 text-sm text-ink">{formatPrice(event.priceInPaise)}</p>
      </div>
    </Link>
  );
}

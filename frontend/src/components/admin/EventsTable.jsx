import { ExternalLink, Pencil, Plus, Trash2 } from 'lucide-react';
import { Link } from 'react-router';
import { formatDay, formatPrice, formatTime } from '../../utils/format.js';
import AvailabilityMeter from '../events/AvailabilityMeter.jsx';
import EventImage from '../events/EventImage.jsx';
import Badge from '../ui/Badge.jsx';
import EventAdminStatus from './EventAdminStatus.jsx';

const iconButton =
  'inline-flex size-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-subtle hover:text-ink focus-visible:outline-2 focus-visible:outline-ink';

export default function EventsTable({ events, onAddSeats, onDelete }) {
  return (
    <div className="relative overflow-x-auto rounded-xl border border-line bg-white">
      <table className="w-full min-w-[800px] text-left text-sm">
        <thead className="border-b border-line bg-subtle/60 text-xs text-muted">
          <tr>
            <th scope="col" className="px-4 py-3 font-medium">Event</th>
            <th scope="col" className="px-4 py-3 font-medium">Date</th>
            <th scope="col" className="px-4 py-3 font-medium">Price</th>
            <th scope="col" className="w-40 px-4 py-3 font-medium">Availability</th>
            <th scope="col" className="px-4 py-3 font-medium">Status</th>
            <th scope="col" className="px-4 py-3 text-right font-medium">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {events.map((event) => (
            <tr key={event.id} className="align-middle">
              <td className="px-4 py-3">
                <div className="flex items-center gap-3">
                  <EventImage
                    src={event.imageUrl}
                    alt=""
                    category={event.category}
                    width={160}
                    className="h-10 w-14 shrink-0 rounded-md"
                  />
                  <div className="min-w-0">
                    <p className="flex items-center gap-2 font-medium">
                      <span className="max-w-48 truncate xl:max-w-72">{event.name}</span>
                      {event.isFeatured && <Badge tone="accent">Featured</Badge>}
                    </p>
                    <p className="max-w-56 truncate text-xs text-muted xl:max-w-80">
                      <span className="font-mono">{event.code}</span> · {event.city}
                    </p>
                  </div>
                </div>
              </td>
              <td className="px-4 py-3 whitespace-nowrap">
                {formatDay(event.date)}
                <span className="block text-xs text-muted">{formatTime(event.date)}</span>
              </td>
              <td className="px-4 py-3 whitespace-nowrap">{formatPrice(event.priceInPaise)}</td>
              <td className="px-4 py-3">
                <AvailabilityMeter event={event} showLabel={false} />
                <p className="mt-1.5 text-xs whitespace-nowrap text-muted tabular-nums">
                  {event.availableSeats.toLocaleString('en-IN')} / {event.totalSeats.toLocaleString('en-IN')} left
                </p>
              </td>
              <td className="px-4 py-3">
                <EventAdminStatus event={event} />
              </td>
              <td className="px-4 py-3">
                <div className="flex justify-end gap-0.5">
                  <Link to={`/events/${event.id}`} className={iconButton} title="View event page" aria-label={`View ${event.name}`}>
                    <ExternalLink aria-hidden="true" className="size-4" />
                  </Link>
                  <Link to={`/admin/events/${event.id}/edit`} className={iconButton} title="Edit event" aria-label={`Edit ${event.name}`}>
                    <Pencil aria-hidden="true" className="size-4" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => onAddSeats(event)}
                    className={iconButton}
                    title="Add seats"
                    aria-label={`Add seats to ${event.name}`}
                  >
                    <Plus aria-hidden="true" className="size-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(event)}
                    className={`${iconButton} hover:bg-accent-soft hover:text-accent`}
                    title="Delete event"
                    aria-label={`Delete ${event.name}`}
                  >
                    <Trash2 aria-hidden="true" className="size-4" />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

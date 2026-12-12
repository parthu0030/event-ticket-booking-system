import { ExternalLink, Pencil, Plus, Trash2 } from 'lucide-react';
import { Link } from 'react-router';
import { formatPrice, formatShortDate, formatTime } from '../../utils/format.js';
import AvailabilityMeter from '../events/AvailabilityMeter.jsx';
import EventImage from '../events/EventImage.jsx';
import Badge from '../ui/Badge.jsx';
import Reveal from '../ui/Reveal.jsx';
import EventAdminStatus from './EventAdminStatus.jsx';

const number = (value) => value.toLocaleString('en-IN');

const iconButton =
  'inline-flex size-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-subtle hover:text-ink focus-visible:outline-2 focus-visible:outline-ink';
const textButton =
  'inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-line bg-white px-3 text-sm font-medium transition-colors hover:border-neutral-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink';

// `returnTo` is the list URL with its filters, so "Edit" can come back to the same view.
function EventActions({ event, returnTo, onAddSeats, onDelete, labelled = false }) {
  const linkState = { from: returnTo };
  if (labelled) {
    return (
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 md:grid-cols-2">
        <Link to={`/events/${event.id}`} className={textButton} aria-label={`View ${event.name}`}>
          <ExternalLink aria-hidden="true" className="size-4" />
          View
        </Link>
        <Link to={`/admin/events/${event.id}/edit`} state={linkState} className={textButton} aria-label={`Edit ${event.name}`}>
          <Pencil aria-hidden="true" className="size-4" />
          Edit
        </Link>
        <button type="button" onClick={() => onAddSeats(event)} className={textButton} aria-label={`Add seats to ${event.name}`}>
          <Plus aria-hidden="true" className="size-4" />
          Add seats
        </button>
        <button
          type="button"
          onClick={() => onDelete(event)}
          className={`${textButton} text-accent hover:border-accent hover:bg-accent-soft`}
          aria-label={`Delete ${event.name}`}
        >
          <Trash2 aria-hidden="true" className="size-4" />
          Delete
        </button>
      </div>
    );
  }
  return (
    <div className="flex justify-end">
      <Link to={`/events/${event.id}`} className={iconButton} title="View on website" aria-label={`View ${event.name}`}>
        <ExternalLink aria-hidden="true" className="size-4" />
      </Link>
      <Link
        to={`/admin/events/${event.id}/edit`}
        state={linkState}
        className={iconButton}
        title="Edit event"
        aria-label={`Edit ${event.name}`}
      >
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
  );
}

function Seats({ event }) {
  return (
    <>
      <AvailabilityMeter event={event} showLabel={false} />
      <p className="mt-1.5 text-xs whitespace-nowrap text-muted tabular-nums">
        <span className="font-medium text-ink">{number(event.availableSeats)}</span> of {number(event.totalSeats)} left
      </p>
    </>
  );
}

const th = 'px-2.5 py-3 font-medium whitespace-nowrap';
const td = 'px-2.5 py-3';

// A table from xl up (it still scrolls sideways if squeezed, with the actions pinned on the
// right) and cards below xl: one per row on phones, two per row from md.
export default function EventsTable({ events, returnTo, onAddSeats, onDelete }) {
  const actions = { returnTo, onAddSeats, onDelete };
  return (
    <>
      <div className="relative hidden animate-rise overflow-x-auto rounded-xl border border-line bg-white xl:block">
        <table className="w-full min-w-[60rem] text-left text-sm">
          <thead className="border-b border-line bg-subtle text-xs text-muted">
            <tr>
              <th scope="col" className="py-3 pl-3">
                <span className="sr-only">Image</span>
              </th>
              <th scope="col" className={th}>Name</th>
              <th scope="col" className={th}>Code</th>
              <th scope="col" className={th}>Category</th>
              <th scope="col" className={th}>Date</th>
              <th scope="col" className={th}>Venue</th>
              <th scope="col" className={`${th} text-right`}>Price</th>
              <th scope="col" className={th}>Seats available</th>
              <th scope="col" className={th}>Status</th>
              <th scope="col" className={`${th} sticky right-0 border-l border-line bg-subtle text-right`}>
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {events.map((event) => (
              <tr key={event.id} className="group align-middle transition-colors hover:bg-canvas">
                <td className="py-3 pl-3">
                  {/* max-w-none: the reset's max-width: 100% would let the table squeeze the image away. */}
                  <EventImage
                    src={event.imageUrl}
                    alt=""
                    category={event.category}
                    width={160}
                    className="h-9 w-12 max-w-none rounded-md"
                  />
                </td>
                <td className={td}>
                  <p className="line-clamp-2 min-w-28 font-medium">{event.name}</p>
                  {event.isFeatured && <Badge tone="accent" className="mt-1">Featured</Badge>}
                </td>
                {/* Long codes wrap after a hyphen. */}
                <td className={`${td} max-w-36 font-mono text-xs`}>{event.code}</td>
                <td className={td}>{event.category}</td>
                <td className={`${td} whitespace-nowrap`}>
                  {formatShortDate(event.date)}
                  <span className="block text-xs text-muted">{formatTime(event.date)}</span>
                </td>
                <td className={td}>
                  <p className="line-clamp-2 min-w-28">{event.venue}</p>
                  <p className="text-xs text-muted">{event.city}</p>
                </td>
                <td className={`${td} text-right whitespace-nowrap tabular-nums`}>{formatPrice(event.priceInPaise)}</td>
                <td className={`${td} w-32`}>
                  <Seats event={event} />
                </td>
                <td className={td}>
                  <EventAdminStatus event={event} />
                </td>
                <td className="sticky right-0 border-l border-line bg-white px-2 py-3 transition-colors group-hover:bg-canvas">
                  <EventActions event={event} {...actions} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="grid gap-3 md:grid-cols-2 md:gap-4 xl:hidden">
        {events.map((event) => (
          <Reveal as="li" key={event.id} className="flex flex-col rounded-xl border border-line bg-white p-4">
            <div className="flex gap-3">
              <EventImage
                src={event.imageUrl}
                alt=""
                category={event.category}
                width={200}
                className="h-16 w-20 shrink-0 rounded-lg"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <p className="leading-snug font-medium">{event.name}</p>
                  <EventAdminStatus event={event} />
                </div>
                <p className="mt-1 text-xs text-muted">
                  <span className="font-mono text-ink">{event.code}</span> · {event.category}
                </p>
              </div>
            </div>
            <dl className="mt-4 mb-4 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
              <div>
                <dt className="text-xs text-muted">Date</dt>
                <dd>
                  {formatShortDate(event.date)}, {formatTime(event.date)}
                </dd>
              </div>
              <div className="min-w-0">
                <dt className="text-xs text-muted">Venue</dt>
                <dd className="truncate">
                  {event.venue}, {event.city}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Price</dt>
                <dd className="tabular-nums">{formatPrice(event.priceInPaise)}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Seats available</dt>
                <dd>
                  <Seats event={event} />
                </dd>
              </div>
            </dl>
            <div className="mt-auto border-t border-line pt-4">
              <EventActions event={event} {...actions} labelled />
            </div>
          </Reveal>
        ))}
      </ul>
    </>
  );
}

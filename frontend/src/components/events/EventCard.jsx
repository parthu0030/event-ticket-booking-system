import { Check, Ticket } from 'lucide-react';
import { Link } from 'react-router';
import useReveal from '../../hooks/useReveal.js';
import { availabilityLabel, isPastEvent, isSellingFast, isSoldOut } from '../../utils/events.js';
import { formatDayAndTime, formatPrice } from '../../utils/format.js';
import { formatMatchScore, matchScoreLabel } from '../../utils/gatherMatch.js';
import EventImage from './EventImage.jsx';
import EventStatusBadge from './EventStatusBadge.jsx';

// `poster` (homepage): portrait card with date, name, venue, price and category.
// `explore`: the same card plus seat availability, a landscape photo on phones (one card
// per row) and a small lift on hover.
const VARIANTS = {
  poster: {
    // Two per row on phones (about 62% of the screen in rails), up to four on wide screens.
    sizes: '(min-width: 1280px) 300px, (min-width: 1024px) 25vw, (min-width: 768px) 34vw, (min-width: 640px) 50vw, 62vw',
    card: 'transition-[border-color,box-shadow] hover:border-neutral-300 hover:shadow-card',
    image: 'aspect-[4/5]',
    body: 'p-3 sm:p-4',
  },
  explore: {
    // One per row on phones, two from 640 px, three beside the filters from 1280 px.
    sizes: '(min-width: 1280px) 320px, (min-width: 640px) 50vw, 100vw',
    card: 'transition duration-300 ease-out-expo hover:border-neutral-300 hover:shadow-lifted motion-safe:hover:-translate-y-1',
    image: 'aspect-[3/2] sm:aspect-[4/5]',
    body: 'p-4',
  },
};

function Availability({ event }) {
  const urgent = !isPastEvent(event) && (isSoldOut(event) || isSellingFast(event));
  return (
    <p className={`mt-1.5 flex items-center gap-1.5 text-xs sm:text-sm ${urgent ? 'font-medium text-accent' : 'text-muted'}`}>
      <Ticket aria-hidden="true" className="size-3.5 shrink-0" strokeWidth={1.75} />
      {availabilityLabel(event)}
    </p>
  );
}

// Gather Match: the score the API calculated and its first reasons. Never computed here.
const MAX_REASONS = 2;

function MatchScore({ match }) {
  return (
    <span className="absolute top-3 right-3 rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-ink shadow-card">
      <span aria-hidden="true">
        {formatMatchScore(match.score, match.maxScore)} <span className="font-medium text-muted">match</span>
      </span>
      <span className="sr-only">{matchScoreLabel(match.score, match.maxScore)}.</span>
    </span>
  );
}

function MatchReasons({ reasons }) {
  return (
    <ul className="mt-2.5 space-y-1">
      {reasons.slice(0, MAX_REASONS).map((reason) => (
        <li key={reason} className="flex gap-1.5 text-xs leading-snug text-neutral-700">
          <Check aria-hidden="true" className="mt-px size-3.5 shrink-0 text-accent" strokeWidth={2} />
          {reason}
        </li>
      ))}
    </ul>
  );
}

// `match` ({ score, maxScore, reasons }) adds the Gather Match score and why it matches.
// `reveal` (grids, not sideways rails) makes the card rise in when it first scrolls into view.
export default function EventCard({ event, variant = 'poster', match, reveal = false, className = '' }) {
  const ended = isPastEvent(event);
  const styles = VARIANTS[variant];
  const revealRef = useReveal();

  return (
    <Link
      ref={reveal ? revealRef : undefined}
      data-reveal={reveal ? '' : undefined}
      to={`/events/${event.id}`}
      className={`group flex flex-col overflow-hidden rounded-2xl border border-line bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${styles.card} ${className}`}
    >
      <div className={`relative overflow-hidden bg-subtle ${styles.image}`}>
        <EventImage
          src={event.imageUrl}
          alt={event.name}
          category={event.category}
          width={960}
          sizes={styles.sizes}
          className={`size-full group-hover:scale-[1.04] ${ended ? 'grayscale' : ''}`}
        />
        <EventStatusBadge event={event} className="absolute top-3 left-3" />
        {match && <MatchScore match={match} />}
      </div>

      <div className={`flex flex-1 flex-col ${styles.body}`}>
        <p className={`text-xs font-medium sm:text-sm ${ended ? 'text-muted' : 'text-accent'}`}>
          {formatDayAndTime(event.date)}
        </p>
        <h3 className="mt-1 line-clamp-2 text-sm leading-snug font-semibold sm:text-base">{event.name}</h3>
        <p className="mt-1 truncate text-xs text-muted sm:text-sm">
          {event.venue}, {event.city}
        </p>
        {variant === 'explore' && <Availability event={event} />}
        {match?.reasons.length > 0 && <MatchReasons reasons={match.reasons} />}
        <div className="mt-auto flex items-center justify-between gap-2 pt-2.5">
          <p className="shrink-0 text-sm font-medium text-ink">{formatPrice(event.priceInPaise)}</p>
          <p className="min-w-0 truncate rounded-full bg-subtle px-2 py-0.5 text-[11px] font-medium text-muted sm:text-xs">
            {event.category}
          </p>
        </div>
      </div>
    </Link>
  );
}

// Page metadata and Schema.org structured data. Everything here is built from what the
// API returns: no ratings, reviews, end times, performers or countries are added,
// because Gather does not store them.
import { isPastEvent } from './events.js';
import { formatDateTime } from './format.js';

export const SITE_NAME = 'Gather';
export const DEFAULT_TITLE = 'Gather — Discover events and book tickets';
export const DEFAULT_DESCRIPTION =
  'Find concerts, comedy, sport, workshops and more near you, see how many seats are left and book tickets in a few steps.';

const MAX_DESCRIPTION = 160;

export const pageTitle = (title) => (title ? `${title} · ${SITE_NAME}` : DEFAULT_TITLE);

export function exploreTitle({ category, city } = {}) {
  if (category && city) return `${category} events in ${city}`;
  if (category) return `${category} events`;
  if (city) return `Events in ${city}`;
  return 'Explore events';
}

export function absoluteUrl(path, siteUrl) {
  return `${siteUrl.replace(/\/+$/, '')}${path.startsWith('/') ? path : `/${path}`}`;
}

// Shortens text to `max` characters at a word boundary, ending with an ellipsis.
export function shorten(text, max = MAX_DESCRIPTION) {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(' ');
  return `${(lastSpace > max / 2 ? cut.slice(0, lastSpace) : cut).replace(/[\s,.;:–—-]+$/, '')}…`;
}

// "17 Dec 2026, 8:00 PM at Tidewater Hall, Mumbai. Three indie bands…", within 160 characters.
export function eventDescription(event) {
  return shorten(`${formatDateTime(event.date)} at ${event.venue}, ${event.city}. ${event.description ?? ''}`);
}

const rupees = (paise) => paise / 100;

export function eventJsonLd(event, siteUrl, now = new Date()) {
  const url = absoluteUrl(`/events/${event.id}`, siteUrl);
  const data = {
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: event.name,
    description: event.description,
    startDate: new Date(event.date).toISOString(),
    eventStatus: 'https://schema.org/EventScheduled',
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    url,
    location: {
      '@type': 'Place',
      name: event.venue,
      address: { '@type': 'PostalAddress', streetAddress: event.address, addressLocality: event.city },
    },
  };
  if (event.imageUrl) data.image = [event.imageUrl];
  if (event.organizer) data.organizer = { '@type': 'Organization', name: event.organizer };
  // Tickets are only sold until the event starts.
  if (!isPastEvent(event, now)) {
    data.offers = {
      '@type': 'Offer',
      url,
      price: rupees(event.priceInPaise),
      priceCurrency: 'INR',
      availability: event.availableSeats === 0 ? 'https://schema.org/SoldOut' : 'https://schema.org/InStock',
    };
  }
  return data;
}

export function siteJsonLd(siteUrl) {
  const home = absoluteUrl('/', siteUrl);
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: SITE_NAME,
      url: home,
      potentialAction: {
        '@type': 'SearchAction',
        target: { '@type': 'EntryPoint', urlTemplate: absoluteUrl('/events?q={search_term_string}', siteUrl) },
        'query-input': 'required name=search_term_string',
      },
    },
    { '@context': 'https://schema.org', '@type': 'Organization', name: SITE_NAME, url: home },
  ];
}

// JSON for a <script type="application/ld+json"> element. "<" is escaped so text from
// an event can never end the script element early.
export function serializeJsonLd(data) {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

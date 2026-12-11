import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  DEFAULT_TITLE,
  absoluteUrl,
  eventDescription,
  eventJsonLd,
  exploreTitle,
  pageTitle,
  serializeJsonLd,
  siteJsonLd,
} from './seo.js';

const SITE = 'https://gather.example';
const NOW = new Date('2026-12-11T12:00:00.000Z');

// Shaped like GET /api/events/:id returns an event.
function event(overrides = {}) {
  return {
    id: 'evt123',
    code: 'NEON-TIDES',
    name: 'Neon Tides: An Indie Night',
    description: 'Three indie bands play an evening set by the water.',
    category: 'Music',
    organizer: 'Tidewater Live',
    venue: 'Tidewater Hall',
    address: '12 Marine Drive',
    city: 'Mumbai',
    date: '2026-12-17T14:30:00.000Z',
    priceInPaise: 89900,
    totalSeats: 300,
    availableSeats: 120,
    imageUrl: 'https://images.example/neon.jpg',
    ...overrides,
  };
}

describe('page titles', () => {
  it('appends the site name to page titles', () => {
    assert.equal(pageTitle('Explore events'), 'Explore events · Gather');
  });

  it('uses the default title when a page has none', () => {
    assert.equal(pageTitle(), DEFAULT_TITLE);
    assert.match(DEFAULT_TITLE, /^Gather/);
  });

  it('names the category and city on Explore when they are filtered', () => {
    assert.equal(exploreTitle({}), 'Explore events');
    assert.equal(exploreTitle({ category: 'Music' }), 'Music events');
    assert.equal(exploreTitle({ city: 'Mumbai' }), 'Events in Mumbai');
    assert.equal(exploreTitle({ category: 'Comedy', city: 'Pune' }), 'Comedy events in Pune');
  });
});

describe('absolute URLs', () => {
  it('joins the site URL and a path without doubling slashes', () => {
    assert.equal(absoluteUrl('/events/evt123', SITE), 'https://gather.example/events/evt123');
    assert.equal(absoluteUrl('/events', `${SITE}/`), 'https://gather.example/events');
    assert.equal(absoluteUrl('/', SITE), 'https://gather.example/');
  });
});

describe('event descriptions', () => {
  it('leads with the date, venue and city, then the event description', () => {
    const text = eventDescription(event());
    assert.match(text, /Tidewater Hall, Mumbai/);
    assert.match(text, /17 Dec 2026/);
    assert.match(text, /Three indie bands/);
  });

  it('stays within 160 characters and does not cut a word in half', () => {
    const text = eventDescription(event({ description: 'word '.repeat(80).trim() }));
    assert.ok(text.length <= 160, `${text.length} characters`);
    assert.match(text, /word…$/);
  });
});

describe('event structured data', () => {
  it('describes the event with facts from the event record only', () => {
    const data = eventJsonLd(event(), SITE, NOW);
    assert.equal(data['@context'], 'https://schema.org');
    assert.equal(data['@type'], 'Event');
    assert.equal(data.name, 'Neon Tides: An Indie Night');
    assert.equal(data.startDate, '2026-12-17T14:30:00.000Z');
    assert.equal(data.url, 'https://gather.example/events/evt123');
    assert.equal(data.eventAttendanceMode, 'https://schema.org/OfflineEventAttendanceMode');
    assert.equal(data.eventStatus, 'https://schema.org/EventScheduled');
    assert.deepEqual(data.image, ['https://images.example/neon.jpg']);
    assert.deepEqual(data.location, {
      '@type': 'Place',
      name: 'Tidewater Hall',
      address: { '@type': 'PostalAddress', streetAddress: '12 Marine Drive', addressLocality: 'Mumbai' },
    });
    assert.deepEqual(data.organizer, { '@type': 'Organization', name: 'Tidewater Live' });
  });

  it('gives the ticket price in rupees with the availability the seat count supports', () => {
    assert.deepEqual(eventJsonLd(event(), SITE, NOW).offers, {
      '@type': 'Offer',
      url: 'https://gather.example/events/evt123',
      price: 899,
      priceCurrency: 'INR',
      availability: 'https://schema.org/InStock',
    });
    assert.equal(eventJsonLd(event({ availableSeats: 0 }), SITE, NOW).offers.availability, 'https://schema.org/SoldOut');
    assert.equal(eventJsonLd(event({ priceInPaise: 49950 }), SITE, NOW).offers.price, 499.5);
    assert.equal(eventJsonLd(event({ priceInPaise: 0 }), SITE, NOW).offers.price, 0);
  });

  it('leaves out offers once the event has started, because tickets are no longer sold', () => {
    const data = eventJsonLd(event({ date: '2026-12-10T14:30:00.000Z' }), SITE, NOW);
    assert.equal(data.offers, undefined);
  });

  it('never claims ratings, reviews, an end time or performers the API does not provide', () => {
    const data = eventJsonLd(event(), SITE, NOW);
    for (const key of ['aggregateRating', 'review', 'endDate', 'performer']) assert.equal(key in data, false, key);
    assert.equal('addressCountry' in data.location.address, false);
  });

  it('omits the image when the event has none', () => {
    assert.equal('image' in eventJsonLd(event({ imageUrl: null }), SITE, NOW), false);
  });
});

describe('site structured data', () => {
  it('describes the website, its event search and the organisation behind it', () => {
    const [website, organization] = siteJsonLd(SITE);
    assert.equal(website['@type'], 'WebSite');
    assert.equal(website.url, 'https://gather.example/');
    assert.deepEqual(website.potentialAction, {
      '@type': 'SearchAction',
      target: { '@type': 'EntryPoint', urlTemplate: 'https://gather.example/events?q={search_term_string}' },
      'query-input': 'required name=search_term_string',
    });
    assert.deepEqual(organization, { '@context': 'https://schema.org', '@type': 'Organization', name: 'Gather', url: 'https://gather.example/' });
  });

  it('escapes "<" so event text cannot close the script element', () => {
    const json = serializeJsonLd({ name: '</script><script>alert(1)</script>' });
    assert.equal(json.includes('<'), false);
    assert.deepEqual(JSON.parse(json), { name: '</script><script>alert(1)</script>' });
  });
});

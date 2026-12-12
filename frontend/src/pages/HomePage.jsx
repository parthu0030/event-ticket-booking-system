import { CalendarX2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import CategoryTiles from '../components/events/CategoryTiles.jsx';
import CityTiles from '../components/events/CityTiles.jsx';
import EventGrid from '../components/events/EventGrid.jsx';
import EventRail from '../components/events/EventRail.jsx';
import FeaturedCarousel, { FeaturedCarouselSkeleton } from '../components/events/FeaturedCarousel.jsx';
import QuickFilters from '../components/events/QuickFilters.jsx';
import SectionHeader from '../components/events/SectionHeader.jsx';
import MatchPromo from '../components/match/MatchPromo.jsx';
import Reveal from '../components/ui/Reveal.jsx';
import Container from '../components/layout/Container.jsx';
import Button from '../components/ui/Button.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import ErrorState from '../components/ui/ErrorState.jsx';
import useAsync from '../hooks/useAsync.js';
import useCity from '../hooks/useCity.js';
import usePageMeta, { SITE_URL } from '../hooks/usePageMeta.js';
import * as eventService from '../services/eventService.js';
import { rangeForPreset } from '../utils/dateRanges.js';
import { byPopularity, seatsSold } from '../utils/events.js';
import { pluralize } from '../utils/format.js';
import { siteJsonLd } from '../utils/seo.js';

const UPCOMING_LIMIT = 8;
const RAIL_LIMIT = 10;
// "Popular" is only claimed when enough events have real bookings to rank.
const MIN_RANKED_EVENTS = 4;

// The second rail ranks events by tickets actually booked (totalSeats - availableSeats).
// Until enough events have bookings, it honestly switches to the admin-featured events.
function secondRail(events, city) {
  const booked = events.filter((event) => seatsSold(event) > 0).sort(byPopularity);
  if (booked.length >= MIN_RANKED_EVENTS) {
    return {
      title: city ? `Popular in ${city}` : 'Popular right now',
      description: 'Ranked by tickets booked',
      events: booked.slice(0, RAIL_LIMIT),
    };
  }
  const featured = events.filter((event) => event.isFeatured);
  if (featured.length === 0) return null;
  return {
    title: 'Featured events',
    description: 'Highlighted by Gather, soonest first',
    events: featured.slice(0, RAIL_LIMIT),
  };
}

function exploreLink(filters) {
  const params = new URLSearchParams(Object.entries(filters).filter(([, value]) => value));
  const query = params.toString();
  return query ? `/events?${query}` : '/events';
}

// Upcoming events in date order (the API sorts soonest first), with quick date and
// category filters. Without filters it shows `cityEvents`, which the page has already
// loaded (the same upcoming events, soonest first); only a filter asks the search endpoint.
function UpcomingSection({ city, cityEvents }) {
  const [filters, setFilters] = useState({ date: '', category: '' });
  const hasFilters = Boolean(filters.date || filters.category);
  const search = useAsync(() => {
    if (!hasFilters) return Promise.resolve(null);
    const range = rangeForPreset(filters.date);
    return eventService.searchEvents({
      city,
      category: filters.category,
      from: range?.from.toISOString(),
      to: range?.to.toISOString(),
    });
  }, [city, filters.date, filters.category]);

  // While a filter loads, the previous list stays on screen (dimmed) instead of a skeleton.
  const data = hasFilters ? (search.data ?? cityEvents) : cityEvents;
  const isLoading = hasFilters ? search.isLoading : cityEvents === undefined;
  // A failed filter request is reported, never replaced by the unfiltered list.
  const error = hasFilters ? search.error : null;
  const { reload } = search;
  const events = data ?? [];

  let content;
  if (error) content = <ErrorState title="We couldn’t load events" error={error} onRetry={reload} />;
  else if (isLoading && !data) content = <EventGrid events={[]} isLoading skeletonCount={4} />;
  else if (events.length === 0) {
    content = (
      <EmptyState
        icon={CalendarX2}
        title="Nothing matches these filters"
        description="Try another date or category."
        action={
          <Button variant="secondary" onClick={() => setFilters({ date: '', category: '' })}>
            Clear filters
          </Button>
        }
      />
    );
  } else {
    content = (
      <>
        <EventGrid events={events.slice(0, UPCOMING_LIMIT)} />
        {events.length > UPCOMING_LIMIT && (
          <div className="mt-8 flex justify-center">
            <Button to={exploreLink(filters)} variant="secondary" size="lg" rounded="xl">
              See all {events.length} events
            </Button>
          </div>
        )}
      </>
    );
  }

  return (
    <section aria-labelledby="upcoming-events">
      <SectionHeader
        id="upcoming-events"
        title={city ? `Upcoming in ${city}` : 'Upcoming events'}
        description={
          isLoading
            ? 'Soonest first'
            : `Soonest first · ${pluralize(events.length, hasFilters ? 'match' : 'event', hasFilters ? 'matches' : 'events')}`
        }
        linkTo={exploreLink(filters)}
      />
      <QuickFilters filters={filters} onChange={(change) => setFilters((current) => ({ ...current, ...change }))} />
      <div className={`mt-6 transition-opacity ${isLoading && data ? 'opacity-60' : ''}`}>{content}</div>
    </section>
  );
}

export default function HomePage() {
  usePageMeta({ path: '/', jsonLd: siteJsonLd(SITE_URL) });
  const { city, setCity } = useCity();
  const { data, error, isLoading, reload } = useAsync(() => eventService.listEvents(), []);

  // The API returns upcoming events (all cities) soonest first; most sections narrow
  // them to the chosen city, while "Explore by location" uses every city.
  const allEvents = useMemo(() => data ?? [], [data]);
  const events = useMemo(() => allEvents.filter((event) => !city || event.city === city), [allEvents, city]);
  const featured = useMemo(() => {
    const picked = events.filter((event) => event.isFeatured);
    return picked.length > 0 ? picked : events.slice(0, 4);
  }, [events]);
  const rail = useMemo(() => secondRail(events, city), [events, city]);
  const place = city || 'every city';

  if (error && !data) {
    return (
      <Container className="py-16">
        <ErrorState title="We couldn’t load events" error={error} onRetry={reload} />
      </Container>
    );
  }

  const loaded = !isLoading || data;

  return (
    <>
      <h1 className="sr-only">Gather: book tickets for events in {place}</h1>

      {!loaded && <FeaturedCarouselSkeleton />}
      {loaded && featured.length > 0 && <FeaturedCarousel key={city} events={featured} />}

      <Container className="space-y-14 py-10 sm:space-y-16 sm:py-14">
        {loaded && events.length === 0 ? (
          <EmptyState
            icon={CalendarX2}
            title={city ? `No upcoming events in ${city}` : 'No upcoming events yet'}
            description={
              city
                ? 'There is nothing scheduled here right now. Try another city.'
                : 'New events will appear here as soon as they are published.'
            }
            action={
              city && (
                <Button variant="secondary" onClick={() => setCity('')}>
                  Show all cities
                </Button>
              )
            }
          />
        ) : (
          <>
            <CategoryTiles events={events} isLoading={!loaded} />
            <Reveal>
              <MatchPromo />
            </Reveal>
            {loaded && rail && (
              <EventRail id="second-rail" title={rail.title} description={rail.description} linkTo="/events" events={rail.events} />
            )}
            <UpcomingSection key={city} city={city} cityEvents={loaded ? events : undefined} />
          </>
        )}
        <CityTiles events={allEvents} isLoading={!loaded} />
      </Container>
    </>
  );
}

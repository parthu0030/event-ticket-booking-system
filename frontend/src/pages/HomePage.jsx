import { CalendarX2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import CategoryTiles from '../components/events/CategoryTiles.jsx';
import EventGrid from '../components/events/EventGrid.jsx';
import EventRail from '../components/events/EventRail.jsx';
import FeaturedCarousel, { FeaturedCarouselSkeleton } from '../components/events/FeaturedCarousel.jsx';
import QuickFilters from '../components/events/QuickFilters.jsx';
import SectionHeader from '../components/events/SectionHeader.jsx';
import Container from '../components/layout/Container.jsx';
import Button from '../components/ui/Button.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import ErrorState from '../components/ui/ErrorState.jsx';
import useAsync from '../hooks/useAsync.js';
import useCity from '../hooks/useCity.js';
import useDocumentTitle from '../hooks/useDocumentTitle.js';
import * as eventService from '../services/eventService.js';
import { rangeForPreset } from '../utils/dateRanges.js';
import { byPopularity } from '../utils/events.js';
import { pluralize } from '../utils/format.js';

const ALL_EVENTS_LIMIT = 8;

function exploreLink(filters) {
  const params = new URLSearchParams(Object.entries(filters).filter(([, value]) => value));
  const query = params.toString();
  return query ? `/events?${query}` : '/events';
}

function AllEventsSection({ city }) {
  const [filters, setFilters] = useState({ date: '', category: '' });
  const { data, error, isLoading, reload } = useAsync(() => {
    const range = rangeForPreset(filters.date);
    return eventService.searchEvents({
      city,
      category: filters.category,
      from: range?.from.toISOString(),
      to: range?.to.toISOString(),
    });
  }, [city, filters.date, filters.category]);

  const events = data ?? [];
  const hasFilters = Boolean(filters.date || filters.category);

  let content;
  if (error && !data) content = <ErrorState title="We couldn’t load events" error={error} onRetry={reload} />;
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
        <EventGrid events={events.slice(0, ALL_EVENTS_LIMIT)} />
        {events.length > ALL_EVENTS_LIMIT && (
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
    <section aria-labelledby="all-events">
      <SectionHeader
        id="all-events"
        title="All events"
        description={hasFilters || isLoading ? undefined : pluralize(events.length, 'upcoming event')}
        linkTo={exploreLink(filters)}
        linkLabel="Explore"
      />
      <QuickFilters filters={filters} onChange={(change) => setFilters((current) => ({ ...current, ...change }))} />
      <div className={`mt-6 transition-opacity ${isLoading && data ? 'opacity-60' : ''}`}>{content}</div>
    </section>
  );
}

export default function HomePage() {
  useDocumentTitle(null);
  const { city, setCity } = useCity();
  const { data, error, isLoading, reload } = useAsync(() => eventService.listEvents(), []);

  // The API returns upcoming events soonest first; the homepage narrows them to the chosen city.
  const events = useMemo(() => (data ?? []).filter((event) => !city || event.city === city), [data, city]);
  const featured = useMemo(() => {
    const picked = events.filter((event) => event.isFeatured);
    return picked.length > 0 ? picked : events.slice(0, 4);
  }, [events]);
  const popular = useMemo(() => [...events].sort(byPopularity).slice(0, 10), [events]);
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
            <EventRail
              id="popular-events"
              title={city ? `Popular in ${city}` : 'Popular right now'}
              description="Most booked first"
              linkTo="/events"
              events={popular}
              isLoading={!loaded}
            />
            <AllEventsSection key={city} city={city} />
          </>
        )}
      </Container>
    </>
  );
}

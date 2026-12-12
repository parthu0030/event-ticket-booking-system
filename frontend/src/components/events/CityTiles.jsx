import { ArrowUpRight, MapPin } from 'lucide-react';
import { Link } from 'react-router';
import useCity from '../../hooks/useCity.js';
import { pluralize } from '../../utils/format.js';
import Reveal from '../ui/Reveal.jsx';
import Skeleton from '../ui/Skeleton.jsx';
import SectionHeader from './SectionHeader.jsx';

const MAX_CATEGORIES_SHOWN = 3;

// Groups upcoming events by city, busiest city first, with each city's categories
// ordered by how many events they have.
function summariseCities(events) {
  const byCity = new Map();
  for (const event of events) {
    const entry = byCity.get(event.city) ?? { name: event.city, count: 0, categories: new Map() };
    entry.count += 1;
    entry.categories.set(event.category, (entry.categories.get(event.category) ?? 0) + 1);
    byCity.set(event.city, entry);
  }
  return [...byCity.values()]
    .map((entry) => ({
      ...entry,
      categories: [...entry.categories.entries()].sort((a, b) => b[1] - a[1]).map(([name]) => name),
    }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

// "Explore by location": one tile per city that has upcoming events, built only from
// the events the API returned. Choosing a city selects it everywhere (like the navbar
// picker) and opens Explore.
export default function CityTiles({ events, isLoading = false }) {
  const { city: selectedCity, setCity } = useCity();
  const cities = summariseCities(events);

  if (!isLoading && cities.length === 0) return null;

  return (
    <section aria-labelledby="explore-cities">
      <SectionHeader
        id="explore-cities"
        title="Explore by location"
        description={isLoading ? undefined : `Upcoming events in ${pluralize(cities.length, 'city', 'cities')}`}
      />
      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        {isLoading
          ? Array.from({ length: 4 }, (_, index) => (
              <li key={index}>
                <Skeleton className="h-[7.5rem] rounded-2xl" />
              </li>
            ))
          : cities.map(({ name, count, categories }) => {
              const selected = name === selectedCity;
              const shown = categories.slice(0, MAX_CATEGORIES_SHOWN);
              const more = categories.length - shown.length;
              return (
                <Reveal as="li" key={name}>
                  <Link
                    to="/events"
                    onClick={() => setCity(name)}
                    aria-label={`${name}: ${pluralize(count, 'upcoming event')}${selected ? ' (your selected city)' : ''}`}
                    className={`group flex h-full flex-col rounded-2xl border bg-white p-4 transition-colors hover:border-neutral-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink sm:p-5 ${
                      selected ? 'border-ink' : 'border-line'
                    }`}
                  >
                    <span className="flex items-start justify-between gap-3">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent">
                        <MapPin aria-hidden="true" className="size-5" />
                      </span>
                      {selected ? (
                        <span className="rounded-full bg-ink px-2.5 py-1 text-xs font-medium text-white">Selected</span>
                      ) : (
                        <ArrowUpRight
                          aria-hidden="true"
                          className="size-5 text-muted transition group-hover:text-ink motion-safe:group-hover:translate-x-0.5 motion-safe:group-hover:-translate-y-0.5"
                        />
                      )}
                    </span>
                    <span className="mt-3 text-base leading-tight font-semibold sm:mt-4 sm:text-lg">{name}</span>
                    <span className="mt-1 text-xs text-muted sm:text-sm">{pluralize(count, 'upcoming event')}</span>
                    <span className="mt-2 line-clamp-2 text-xs leading-relaxed text-muted">
                      {shown.join(' · ')}
                      {more > 0 && ` · +${more} more`}
                    </span>
                  </Link>
                </Reveal>
              );
            })}
      </ul>
    </section>
  );
}

import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router';
import { CATEGORIES } from '../../utils/categories.js';
import { pluralize } from '../../utils/format.js';
import ScrollRail from '../ui/ScrollRail.jsx';
import Skeleton from '../ui/Skeleton.jsx';
import EventImage from './EventImage.jsx';

const TILE_WIDTH =
  'w-[8.75rem] shrink-0 snap-start sm:w-40 lg:w-[calc((100%-7.5rem)/6)] xl:w-[calc((100%-10.5rem)/8)]';

// Tall category tiles with a fixed cover photo per category and the number of upcoming
// events (in the selected city) taken from the API data. Each opens Explore filtered
// to that category. A horizontal rail on phones; 6 to 8 tiles per row on wide screens.
export default function CategoryTiles({ events, isLoading = false }) {
  const tiles = CATEGORIES.map((category) => ({
    ...category,
    count: events.filter((event) => event.category === category.name).length,
  }));

  return (
    <ScrollRail id="explore-categories" title="Browse by category" linkTo="/events" linkLabel="All events">
      {tiles.map((tile) => (
        <Link
          key={tile.name}
          to={`/events?category=${encodeURIComponent(tile.name)}`}
          aria-label={isLoading ? tile.name : `${tile.name}: ${tile.count ? pluralize(tile.count, 'upcoming event') : 'no upcoming events'}`}
          className={`group flex flex-col overflow-hidden rounded-2xl border border-line bg-white transition-[border-color,box-shadow] hover:border-neutral-400 hover:shadow-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${TILE_WIDTH}`}
        >
          <span className="flex flex-1 flex-col justify-center px-3 pt-3.5 pb-3 text-center">
            <span className="text-sm leading-tight font-semibold">{tile.name}</span>
            {isLoading ? (
              <Skeleton className="mx-auto mt-1.5 h-3 w-12" />
            ) : (
              <span className="mt-1 text-xs text-muted">{tile.count ? pluralize(tile.count, 'event') : 'None yet'}</span>
            )}
          </span>
          <span className="mx-2.5 mb-2.5 block aspect-square overflow-hidden rounded-xl bg-subtle">
            <EventImage
              src={tile.image}
              alt=""
              category={tile.name}
              width={400}
              className="size-full group-hover:scale-[1.04]"
            />
          </span>
        </Link>
      ))}
      <Link
        to="/events"
        className={`flex flex-col justify-between rounded-2xl bg-ink p-4 text-white transition-colors hover:bg-neutral-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${TILE_WIDTH}`}
      >
        <span className="text-sm text-neutral-400">Not sure yet?</span>
        <span className="flex items-end justify-between gap-2 text-base leading-snug font-semibold">
          Browse all events
          <ArrowRight aria-hidden="true" className="size-5 shrink-0" />
        </span>
      </Link>
    </ScrollRail>
  );
}

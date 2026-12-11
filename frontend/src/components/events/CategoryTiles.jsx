import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router';
import { CATEGORIES } from '../../utils/categories.js';
import { byPopularity } from '../../utils/events.js';
import { pluralize } from '../../utils/format.js';
import ScrollRail from '../ui/ScrollRail.jsx';
import Skeleton from '../ui/Skeleton.jsx';
import EventImage from './EventImage.jsx';

const TILE_WIDTH =
  'w-[8.75rem] shrink-0 snap-start sm:w-40 lg:w-[calc((100%-7.5rem)/6)] xl:w-[calc((100%-10.5rem)/8)]';

// Tall category tiles. Each uses the photo of the most popular upcoming event in that
// category (from the API), or the category icon when there is none.
export default function CategoryTiles({ events, isLoading = false }) {
  const tiles = CATEGORIES.map((category) => {
    const inCategory = events.filter((event) => event.category === category.name);
    const cover = [...inCategory].sort(byPopularity).find((event) => event.imageUrl);
    return { ...category, count: inCategory.length, imageUrl: cover?.imageUrl };
  });

  return (
    <ScrollRail id="explore-categories" title="Explore events">
      {tiles.map((tile) => (
        <Link
          key={tile.name}
          to={`/events?category=${encodeURIComponent(tile.name)}`}
          className={`group flex flex-col overflow-hidden rounded-2xl border border-line bg-white transition-colors hover:border-neutral-400 ${TILE_WIDTH}`}
        >
          <span className="flex flex-1 flex-col justify-center px-3 pt-3.5 pb-3 text-center">
            <span className="text-sm leading-tight font-semibold">{tile.name}</span>
            {isLoading ? (
              <Skeleton className="mx-auto mt-1.5 h-3 w-12" />
            ) : (
              <span className="mt-1 text-xs text-muted">{tile.count ? pluralize(tile.count, 'event') : 'No events yet'}</span>
            )}
          </span>
          <span className="mx-2.5 mb-2.5 block aspect-square overflow-hidden rounded-xl bg-subtle">
            {isLoading ? (
              <Skeleton className="size-full rounded-none" />
            ) : (
              <EventImage
              src={tile.imageUrl}
              alt=""
              category={tile.name}
              width={400}
              className="size-full transition-transform duration-500 group-hover:scale-[1.04]"
              />
            )}
          </span>
        </Link>
      ))}
      <Link
        to="/events"
        className={`flex flex-col justify-between rounded-2xl bg-ink p-4 text-white transition-colors hover:bg-neutral-800 ${TILE_WIDTH}`}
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

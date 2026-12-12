import EventCard from './EventCard.jsx';
import EventCardSkeleton from './EventCardSkeleton.jsx';

const COLUMNS = { 3: 'md:grid-cols-3', 4: 'md:grid-cols-3 lg:grid-cols-4' };

// `layout="explore"` is the Explore page's grid: one card per row on phones, then two
// and three columns, with cards that show seat availability.
export default function EventGrid({ events, isLoading = false, skeletonCount = 8, columns = 4, layout = 'poster', gridRef }) {
  const explore = layout === 'explore';
  const gridClass = explore
    ? 'grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6 xl:grid-cols-3'
    : `grid grid-cols-2 gap-3 sm:gap-6 ${COLUMNS[columns]}`;

  return (
    <div ref={gridRef} className={gridClass} aria-busy={isLoading || undefined}>
      {isLoading
        ? Array.from({ length: skeletonCount }, (_, index) => (
            <EventCardSkeleton key={index} imageClassName={explore ? 'aspect-[3/2] sm:aspect-[4/5]' : undefined} />
          ))
        : events.map((event) => <EventCard key={event.id} event={event} variant={explore ? 'explore' : 'poster'} reveal />)}
    </div>
  );
}

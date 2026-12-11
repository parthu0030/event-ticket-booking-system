import EventCard from './EventCard.jsx';
import EventCardSkeleton from './EventCardSkeleton.jsx';

const COLUMNS = { 3: 'md:grid-cols-3', 4: 'md:grid-cols-3 lg:grid-cols-4' };

export default function EventGrid({ events, isLoading = false, skeletonCount = 8, columns = 4 }) {
  return (
    <div className={`grid grid-cols-2 gap-3 sm:gap-6 ${COLUMNS[columns]}`} aria-busy={isLoading || undefined}>
      {isLoading
        ? Array.from({ length: skeletonCount }, (_, index) => <EventCardSkeleton key={index} />)
        : events.map((event) => <EventCard key={event.id} event={event} />)}
    </div>
  );
}

import ScrollRail from '../ui/ScrollRail.jsx';
import EventCard from './EventCard.jsx';
import EventCardSkeleton from './EventCardSkeleton.jsx';

// About 1.5 cards on phones, then 2, 3 and 4 per screen.
const ITEM_WIDTH =
  'w-[62%] shrink-0 snap-start sm:w-[calc((100%-1rem)/2)] md:w-[calc((100%-2rem)/3)] lg:w-[calc((100%-4.5rem)/4)]';

export default function EventRail({ id, title, description, linkTo, events, isLoading }) {
  return (
    <ScrollRail id={id} title={title} description={description} linkTo={linkTo}>
      {isLoading
        ? Array.from({ length: 4 }, (_, index) => <EventCardSkeleton key={index} className={ITEM_WIDTH} />)
        : events.map((event) => <EventCard key={event.id} event={event} className={ITEM_WIDTH} />)}
    </ScrollRail>
  );
}

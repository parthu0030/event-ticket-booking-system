import EventImage from '../events/EventImage.jsx';

// Three photos in an editorial arrangement: a row of three on phones, one tall photo beside
// two stacked ones on wide screens, where the caller sets the height (e.g. lg:h-96).
// Decorative, so the images have empty alt text.
// `photos` is [{ src, category }]; the caller passes real event or category photos.
export default function MatchCollage({ photos, className = '' }) {
  return (
    <div aria-hidden="true" className={`grid grid-cols-3 gap-2 sm:gap-3 lg:grid-cols-2 lg:grid-rows-2 ${className}`}>
      {photos.slice(0, 3).map((photo, index) => (
        <div
          key={`${photo.src}-${index}`}
          className={`aspect-[4/5] overflow-hidden rounded-2xl bg-subtle lg:aspect-auto ${index === 0 ? 'lg:row-span-2' : ''}`}
        >
          <EventImage
            src={photo.src}
            alt=""
            category={photo.category}
            width={640}
            sizes="(min-width: 1024px) 220px, 33vw"
            className="size-full"
          />
        </div>
      ))}
    </div>
  );
}

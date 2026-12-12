import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { imageVariant } from '../../utils/events.js';
import { formatDayAndTime, formatPrice } from '../../utils/format.js';
import Container from '../layout/Container.jsx';
import Button from '../ui/Button.jsx';
import Skeleton from '../ui/Skeleton.jsx';
import EventImage from './EventImage.jsx';

const ADVANCE_AFTER_MS = 6000;
const SWIPE_THRESHOLD_PX = 50;

const sideArrowClass =
  'absolute top-1/2 z-10 hidden size-11 -translate-y-1/2 items-center justify-center rounded-full bg-white text-ink shadow-card ring-1 ring-line transition-colors hover:ring-neutral-400 lg:flex';
const inlineArrowClass =
  'flex size-10 items-center justify-center rounded-full bg-white text-ink ring-1 ring-line transition-colors hover:ring-neutral-400 lg:hidden';
const pauseClass =
  'flex size-10 items-center justify-center rounded-full bg-white text-ink ring-1 ring-line transition-colors hover:ring-neutral-400 lg:ml-2 lg:size-9';

// Takes the same height as a loaded slide, line for line (badges, date, title, venue, price,
// button, then the row of dots), so the page below does not jump when the events arrive.
// The title is two lines on phones and one from 640 px, as most event names are; on large
// screens the photo sets the height. The dots row is lower without the Pause button, which
// is shown only when the slideshow plays by itself (not with reduced motion).
export function FeaturedCarouselSkeleton() {
  return (
    <div className="border-b border-line bg-white">
      <Container className="py-8 sm:py-12 lg:py-16">
        <div className="grid items-center gap-7 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] lg:gap-16 lg:px-12">
          <div className="order-2 lg:order-1">
            <Skeleton className="h-6 w-40" />
            <Skeleton className="mt-4 h-5 w-36 sm:h-6" />
            <div className="mt-2 flex h-[2.16em] flex-col justify-center gap-[0.28em] text-3xl sm:h-[1.08em] sm:text-4xl lg:h-[2.16em] lg:text-[52px]">
              <Skeleton className="h-[0.8em] w-full max-w-lg" />
              <Skeleton className="h-[0.8em] w-2/3 sm:hidden lg:block" />
            </div>
            <Skeleton className="mt-3 h-6 w-56 sm:h-7" />
            <Skeleton className="mt-5 h-6 w-28 sm:h-7" />
            <Skeleton className="mt-6 h-13 w-52 rounded-xl sm:h-14" />
          </div>
          <Skeleton className="order-1 aspect-[4/3] w-full rounded-2xl sm:aspect-[16/10] lg:order-2 lg:aspect-[4/5]" />
        </div>
        <div className="mt-6 flex h-10 items-center justify-center sm:mt-8 lg:h-9 lg:motion-reduce:h-6">
          <Skeleton className="h-1.5 w-24 rounded-full" />
        </div>
      </Container>
    </div>
  );
}

// Homepage hero: one event at a time over a blurred copy of its photo. Advances every
// few seconds unless the pointer or focus is inside it, the user stopped it with the
// pause button, or the user prefers reduced motion. Previous/next arrows sit beside the
// slide on wide screens and around the dots on smaller ones; touch users can also swipe.
export default function FeaturedCarousel({ events }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [stopped, setStopped] = useState(false);
  const [reduceMotion] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const touchStartX = useRef(null);
  const count = events.length;
  const current = events[index % count];
  const canAutoplay = count > 1 && !reduceMotion;
  const autoplaying = canAutoplay && !stopped && !paused;

  // Fetch the next slide's photos ahead of time, so it never appears before its image,
  // without downloading every slide on page load.
  useEffect(() => {
    const next = events[(index + 1) % count];
    if (count < 2 || !next.imageUrl) return;
    new Image().src = imageVariant(next.imageUrl, 1000);
    new Image().src = imageVariant(next.imageUrl, 320);
  }, [events, index, count]);

  useEffect(() => {
    if (!autoplaying) return undefined;
    const timer = setTimeout(() => setIndex((value) => (value + 1) % count), ADVANCE_AFTER_MS);
    return () => clearTimeout(timer);
  }, [index, count, autoplaying]);

  const go = (step) => setIndex((value) => (value + step + count) % count);

  // overflow-clip, not overflow-hidden: the enlarged, blurred backdrop overflows the
  // section, and a hidden-overflow box can still be scrolled (keyboard focus did so,
  // shifting the backdrop and uncovering a dark band). A clipped box cannot scroll.
  return (
    <section
      aria-roledescription="carousel"
      aria-label="Featured events"
      className="relative overflow-clip border-b border-line bg-white"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false);
      }}
      onTouchStart={(event) => {
        touchStartX.current = event.touches[0].clientX;
      }}
      onTouchEnd={(event) => {
        if (touchStartX.current === null || count < 2) return;
        const distance = event.changedTouches[0].clientX - touchStartX.current;
        touchStartX.current = null;
        if (Math.abs(distance) >= SWIPE_THRESHOLD_PX) go(distance < 0 ? 1 : -1);
      }}
    >
      {/* The blurred backdrop fades in with each slide and, on large screens, drifts very
          slowly (motion-safe only; skipped on phones to spare their GPUs). */}
      {current.imageUrl && (
        <div key={current.id} aria-hidden="true" className="absolute inset-0 animate-fade-in [animation-duration:900ms]">
          <img
            src={imageVariant(current.imageUrl, 320)}
            alt=""
            className="size-full scale-125 object-cover blur-3xl motion-safe:lg:animate-drift"
          />
          <div className="absolute inset-0 bg-white/75" />
        </div>
      )}

      <Container className="relative py-8 sm:py-12 lg:py-16">
        {/* Slide changes are announced only while the carousel is not advancing by itself. */}
        <div aria-live={autoplaying ? 'off' : 'polite'}>
          <div
            key={current.id}
            role="group"
            aria-roledescription="slide"
            aria-label={`${(index % count) + 1} of ${count}`}
            className="grid items-center gap-7 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] lg:gap-16 lg:px-12"
          >
            <div className="order-2 lg:order-1">
              <p className="flex animate-fade-up flex-wrap items-center gap-2.5 text-xs font-semibold tracking-wider uppercase">
                <span className={`rounded-full px-2.5 py-1 ${current.isFeatured ? 'bg-accent text-white' : 'bg-ink text-white'}`}>
                  {current.isFeatured ? 'Featured' : 'Coming up'}
                </span>
                <span className="text-muted">{current.category}</span>
              </p>
              <p className="mt-4 animate-fade-up text-sm font-semibold text-accent [animation-delay:70ms] sm:text-base">
                {formatDayAndTime(current.date)}
              </p>
              <h2 className="mt-2 animate-fade-up text-3xl leading-[1.08] font-bold tracking-tight text-balance [--rise:26px] [animation-delay:120ms] sm:text-4xl lg:text-[52px]">
                {current.name}
              </h2>
              <p className="mt-3 animate-fade-up text-base font-medium [animation-delay:190ms] sm:text-xl">
                {current.venue}, {current.city}
              </p>
              <p className="mt-5 animate-fade-up text-base font-semibold [animation-delay:250ms] sm:text-lg">
                {formatPrice(current.priceInPaise)}
                {current.priceInPaise > 0 && <span className="text-sm font-normal text-muted"> per ticket</span>}
              </p>
              <Button
                to={`/events/${current.id}`}
                size="xl"
                rounded="xl"
                className="mt-6 animate-fade-up [animation-delay:310ms] hover:shadow-lifted sm:h-14 sm:px-10"
              >
                View event details
                <ArrowRight aria-hidden="true" className="size-5 transition-transform duration-300 ease-out-expo group-hover/button:translate-x-1" />
              </Button>
            </div>

            <Link
              to={`/events/${current.id}`}
              tabIndex={-1}
              aria-hidden="true"
              className="order-1 block animate-image-in lg:order-2"
            >
              <EventImage
                src={current.imageUrl}
                alt=""
                category={current.category}
                width={1000}
                priority
                className="aspect-[4/3] w-full rounded-2xl shadow-raised sm:aspect-[16/10] lg:aspect-[4/5]"
              />
            </Link>
          </div>
        </div>

        {count > 1 && (
          <>
            <button type="button" onClick={() => go(-1)} className={`${sideArrowClass} left-2`} aria-label="Previous featured event">
              <ChevronLeft aria-hidden="true" className="size-5" />
            </button>
            <button type="button" onClick={() => go(1)} className={`${sideArrowClass} right-2`} aria-label="Next featured event">
              <ChevronRight aria-hidden="true" className="size-5" />
            </button>
            <div className="mt-6 flex items-center justify-center gap-3 sm:mt-8 lg:gap-1.5">
              <button type="button" onClick={() => go(-1)} className={inlineArrowClass} aria-label="Previous featured event">
                <ChevronLeft aria-hidden="true" className="size-5" />
              </button>
              <div className="flex gap-1.5">
                {events.map((event, dotIndex) => (
                  <button
                    key={event.id}
                    type="button"
                    onClick={() => setIndex(dotIndex)}
                    aria-label={`Show featured event ${dotIndex + 1}: ${event.name}`}
                    aria-current={dotIndex === index % count ? 'true' : undefined}
                    className="flex h-10 min-w-6 items-center justify-center lg:h-6"
                  >
                    <span
                      className={`block h-1.5 rounded-full transition-all ${
                        dotIndex === index % count ? 'w-7 bg-ink' : 'w-1.5 bg-neutral-400/70 hover:bg-neutral-500'
                      }`}
                    />
                  </button>
                ))}
              </div>
              <button type="button" onClick={() => go(1)} className={inlineArrowClass} aria-label="Next featured event">
                <ChevronRight aria-hidden="true" className="size-5" />
              </button>
              {canAutoplay && (
                <button
                  type="button"
                  onClick={() => setStopped((value) => !value)}
                  className={pauseClass}
                  aria-label={stopped ? 'Play featured events slideshow' : 'Pause featured events slideshow'}
                >
                  {stopped ? <Play aria-hidden="true" className="size-4" /> : <Pause aria-hidden="true" className="size-4" />}
                </button>
              )}
            </div>
          </>
        )}
      </Container>
    </section>
  );
}

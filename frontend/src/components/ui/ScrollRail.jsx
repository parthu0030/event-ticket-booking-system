import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import useReveal from '../../hooks/useReveal.js';
import SectionHeader from '../events/SectionHeader.jsx';

const arrowClass =
  'flex size-9 items-center justify-center rounded-full border border-line bg-white text-ink transition-colors hover:border-neutral-400 disabled:cursor-default disabled:opacity-35 disabled:hover:border-line';

// A titled, horizontally scrolling row. Touch users swipe; from the medium breakpoint
// up, arrow buttons scroll by roughly one screen of items. Children set their own widths.
export default function ScrollRail({ id, title, description, linkTo, linkLabel, children }) {
  const trackRef = useRef(null);
  const revealRef = useReveal();
  const [edges, setEdges] = useState({ atStart: true, atEnd: true });

  const measure = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    const atStart = track.scrollLeft <= 1;
    const atEnd = track.scrollLeft + track.clientWidth >= track.scrollWidth - 1;
    setEdges((current) => (current.atStart === atStart && current.atEnd === atEnd ? current : { atStart, atEnd }));
  }, []);

  useEffect(() => {
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(trackRef.current);
    return () => observer.disconnect();
  }, [measure, children]);

  function scrollByPage(direction) {
    const track = trackRef.current;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    track.scrollBy({ left: direction * track.clientWidth * 0.9, behavior: reduceMotion ? 'auto' : 'smooth' });
  }

  return (
    <section ref={revealRef} data-reveal="" aria-labelledby={id}>
      <SectionHeader id={id} title={title} description={description} linkTo={linkTo} linkLabel={linkLabel}>
        {!(edges.atStart && edges.atEnd) && (
          <div className="hidden gap-2 md:flex">
            <button type="button" className={arrowClass} onClick={() => scrollByPage(-1)} disabled={edges.atStart} aria-label={`Scroll ${title} back`}>
              <ChevronLeft aria-hidden="true" className="size-4" />
            </button>
            <button type="button" className={arrowClass} onClick={() => scrollByPage(1)} disabled={edges.atEnd} aria-label={`Scroll ${title} forward`}>
              <ChevronRight aria-hidden="true" className="size-4" />
            </button>
          </div>
        )}
      </SectionHeader>
      <div
        ref={trackRef}
        onScroll={measure}
        className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto overscroll-x-contain px-4 pb-1 scrollbar-none sm:-mx-6 sm:scroll-px-6 sm:px-6 lg:mx-0 lg:scroll-px-0 lg:gap-6 lg:px-0"
      >
        {children}
      </div>
    </section>
  );
}

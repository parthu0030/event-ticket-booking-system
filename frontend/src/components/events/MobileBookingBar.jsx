import { useEffect, useRef } from 'react';
import { formatPrice } from '../../utils/format.js';
import Button from '../ui/Button.jsx';
import { getBookingState } from './bookingState.js';
import QuantitySelector from './QuantitySelector.jsx';

// Fixed to the bottom of the screen below the large breakpoint, so booking stays in reach.
// It publishes its height as --mobile-booking-bar-height, which the page uses as bottom
// padding, so the bar never covers the end of the page (the footer links included).
export default function MobileBookingBar({
  event,
  quantity,
  onQuantityChange,
  onBook,
  isSubmitting,
  error,
  isAuthenticated,
  isCheckingSession,
  showResumeNotice,
}) {
  const { canBook, maxQuantity, label } = getBookingState(event);
  const barRef = useRef(null);

  useEffect(() => {
    const bar = barRef.current;
    const root = document.documentElement;
    // Hidden from the large breakpoint up, where the height becomes 0.
    const update = () => root.style.setProperty('--mobile-booking-bar-height', `${bar.offsetHeight}px`);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(bar);
    return () => {
      observer.disconnect();
      root.style.removeProperty('--mobile-booking-bar-height');
    };
  }, []);

  return (
    <div
      ref={barRef}
      className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-raised lg:hidden"
    >
      <div className="mx-auto max-w-xl">
        {error && (
          <p role="alert" className="mb-2 text-sm text-accent">
            {error}
          </p>
        )}
        {showResumeNotice && !error && (
          <p role="status" className="mb-2 text-sm text-muted">
            You’re logged in. Check the quantity, then book to confirm.
          </p>
        )}
        {canBook ? (
          <>
            <p className="mb-2.5 flex items-baseline justify-between gap-3 text-sm">
              <span className="text-muted">
                {formatPrice(event.priceInPaise)}
                {event.priceInPaise > 0 && ' per ticket'}
              </span>
              <span>
                <span className="text-muted">Total </span>
                <span key={quantity} className="inline-block animate-tick font-semibold tabular-nums">
                  {formatPrice(event.priceInPaise * quantity)}
                </span>
              </span>
            </p>
            <div className="flex items-center gap-3">
              <QuantitySelector value={quantity} onChange={onQuantityChange} max={maxQuantity} disabled={isSubmitting} size="sm" />
              <Button rounded="xl" className="flex-1" onClick={onBook} loading={isSubmitting} disabled={isCheckingSession}>
                {isAuthenticated || isCheckingSession ? 'Book tickets' : 'Log in to book'}
              </Button>
            </div>
          </>
        ) : (
          <Button rounded="xl" className="w-full" disabled>
            {label}
          </Button>
        )}
      </div>
    </div>
  );
}

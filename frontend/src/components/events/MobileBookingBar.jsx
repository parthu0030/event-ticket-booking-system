import { formatAmount } from '../../utils/format.js';
import Button from '../ui/Button.jsx';
import { getBookingState } from './bookingState.js';
import QuantitySelector from './QuantitySelector.jsx';

// Fixed to the bottom of the screen below the large breakpoint, so booking stays in reach.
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

  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-raised lg:hidden">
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
          <div className="flex items-center gap-3">
            <QuantitySelector value={quantity} onChange={onQuantityChange} max={maxQuantity} disabled={isSubmitting} size="sm" />
            <Button rounded="xl" className="flex-1" onClick={onBook} loading={isSubmitting} disabled={isCheckingSession}>
              {isAuthenticated || isCheckingSession ? `Book · ${formatAmount(event.priceInPaise * quantity)}` : 'Log in to book'}
            </Button>
          </div>
        ) : (
          <Button rounded="xl" className="w-full" disabled>
            {label}
          </Button>
        )}
      </div>
    </div>
  );
}

import { Info } from 'lucide-react';
import { formatAmount, formatPrice } from '../../utils/format.js';
import Alert from '../ui/Alert.jsx';
import Button from '../ui/Button.jsx';
import AvailabilityMeter from './AvailabilityMeter.jsx';
import { getBookingState } from './bookingState.js';
import QuantitySelector from './QuantitySelector.jsx';

export default function BookingPanel({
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
  const { canBook, maxQuantity, reason, label } = getBookingState(event);
  const total = event.priceInPaise * quantity;

  return (
    <section aria-labelledby="booking-panel-title" className="rounded-2xl border border-line bg-white p-6 shadow-raised">
      <h2 id="booking-panel-title" className="text-sm font-medium text-muted">
        Tickets
      </h2>
      <p className="mt-1 text-2xl font-semibold tracking-tight">
        {formatPrice(event.priceInPaise)}
        {event.priceInPaise > 0 && <span className="text-sm font-normal text-muted"> per ticket</span>}
      </p>

      <AvailabilityMeter event={event} className="mt-5" />

      {canBook ? (
        <>
          <div className="mt-6 flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium">Quantity</p>
              <p className="text-xs text-muted">Up to {maxQuantity} per booking</p>
            </div>
            <QuantitySelector value={quantity} onChange={onQuantityChange} max={maxQuantity} disabled={isSubmitting} />
          </div>

          <dl className="mt-6 space-y-2 border-t border-line pt-5 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-muted">
                {formatPrice(event.priceInPaise)} × {quantity}
              </dt>
              <dd className="overflow-hidden">
                <span key={total} className="inline-block animate-tick">
                  {formatAmount(total)}
                </span>
              </dd>
            </div>
            <div className="flex justify-between gap-4 text-base font-semibold">
              <dt>Total</dt>
              <dd className="overflow-hidden">
                <span key={total} className="inline-block animate-tick">
                  {formatAmount(total)}
                </span>
              </dd>
            </div>
          </dl>

          {error && (
            <Alert className="mt-5" title="Booking failed">
              {error}
            </Alert>
          )}
          {showResumeNotice && !error && (
            <Alert tone="info" className="mt-5" title="You’re logged in">
              Check the quantity, then select Book tickets to confirm.
            </Alert>
          )}

          {/* While an earlier session is checked, show the signed-in label rather than flash "Log in". */}
          <Button
            size="xl"
            rounded="xl"
            className="mt-5 w-full"
            onClick={onBook}
            loading={isSubmitting}
            disabled={isCheckingSession}
          >
            {isAuthenticated || isCheckingSession ? 'Book tickets' : 'Log in to book'}
          </Button>
          <p className="mt-3 flex gap-2 text-xs leading-relaxed text-muted">
            <Info aria-hidden="true" className="mt-px size-3.5 shrink-0" />
            No payment is collected. Your seats are reserved as soon as you book, and you can cancel any time before the event.
          </p>
        </>
      ) : (
        <>
          <Alert tone="info" className="mt-6" title={label}>
            {reason}
          </Alert>
          <Button size="xl" rounded="xl" className="mt-5 w-full" disabled>
            {label}
          </Button>
        </>
      )}
    </section>
  );
}

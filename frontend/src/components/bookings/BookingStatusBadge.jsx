import { CircleCheck, CircleX } from 'lucide-react';
import Badge from '../ui/Badge.jsx';

// A booking that changes status (cancelled from My bookings) swaps its badge with a short
// pop of the new icon.
export default function BookingStatusBadge({ status }) {
  if (status === 'CANCELLED') {
    return (
      <Badge key={status} tone="neutral" className="animate-fade-in">
        <CircleX aria-hidden="true" className="size-3.5 animate-pop" />
        Cancelled
      </Badge>
    );
  }
  return (
    <Badge key={status} tone="success">
      <CircleCheck aria-hidden="true" className="size-3.5" />
      Confirmed
    </Badge>
  );
}

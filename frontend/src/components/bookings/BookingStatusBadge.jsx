import { CircleCheck, CircleX } from 'lucide-react';
import Badge from '../ui/Badge.jsx';

export default function BookingStatusBadge({ status }) {
  if (status === 'CANCELLED') {
    return (
      <Badge tone="neutral">
        <CircleX aria-hidden="true" className="size-3.5" />
        Cancelled
      </Badge>
    );
  }
  return (
    <Badge tone="success">
      <CircleCheck aria-hidden="true" className="size-3.5" />
      Confirmed
    </Badge>
  );
}

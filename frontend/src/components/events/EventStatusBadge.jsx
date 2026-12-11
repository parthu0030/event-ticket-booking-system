import { isPastEvent, isSellingFast, isSoldOut } from '../../utils/events.js';
import Badge from '../ui/Badge.jsx';

// Highlights availability that affects booking; renders nothing for ordinary events.
export default function EventStatusBadge({ event, className = '' }) {
  if (isPastEvent(event)) return <Badge tone="dark" className={className}>Event ended</Badge>;
  if (isSoldOut(event)) return <Badge tone="dark" className={className}>Sold out</Badge>;
  if (isSellingFast(event)) return <Badge tone="lightAccent" className={className}>Selling fast</Badge>;
  return null;
}

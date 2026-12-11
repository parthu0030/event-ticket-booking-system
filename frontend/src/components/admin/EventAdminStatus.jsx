import { isPastEvent, isSoldOut } from '../../utils/events.js';
import Badge from '../ui/Badge.jsx';

export default function EventAdminStatus({ event }) {
  if (isPastEvent(event)) return <Badge>Ended</Badge>;
  if (isSoldOut(event)) return <Badge tone="dark">Sold out</Badge>;
  return <Badge tone="success">On sale</Badge>;
}

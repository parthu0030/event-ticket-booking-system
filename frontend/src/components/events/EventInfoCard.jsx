import { CalendarClock, MapPin } from 'lucide-react';
import { formatFullDate, formatTime } from '../../utils/format.js';

function Row({ icon: Icon, title, detail }) {
  return (
    <div className="flex items-start gap-3.5 py-4 first:pt-0 last:pb-0">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-line">
        <Icon aria-hidden="true" className="size-5 text-ink" strokeWidth={1.75} />
      </span>
      <div className="min-w-0">
        <p className="text-sm font-semibold">{title}</p>
        <p className="mt-0.5 text-sm text-muted">{detail}</p>
      </div>
    </div>
  );
}

// Venue and time summary shown beside (desktop) or above (mobile) the event details.
export default function EventInfoCard({ event, className = '' }) {
  return (
    <div className={`divide-y divide-line rounded-2xl border border-line bg-white p-5 ${className}`}>
      <Row icon={MapPin} title={`${event.venue}, ${event.city}`} detail={event.address} />
      <Row icon={CalendarClock} title={formatFullDate(event.date)} detail={`Starts at ${formatTime(event.date)}`} />
    </div>
  );
}

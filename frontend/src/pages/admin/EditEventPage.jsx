import { CalendarX2, ExternalLink } from 'lucide-react';
import { useLocation, useNavigate, useParams } from 'react-router';
import EventForm from '../../components/admin/EventForm.jsx';
import BackLink from '../../components/layout/BackLink.jsx';
import Button from '../../components/ui/Button.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import ErrorState from '../../components/ui/ErrorState.jsx';
import Spinner from '../../components/ui/Spinner.jsx';
import useAsync from '../../hooks/useAsync.js';
import useCity from '../../hooks/useCity.js';
import usePageMeta from '../../hooks/usePageMeta.js';
import useToast from '../../hooks/useToast.js';
import * as eventService from '../../services/eventService.js';

// Back to the list view the admin came from (with its filters), or the plain list.
function listUrl(state) {
  const from = state?.from;
  return typeof from === 'string' && from.startsWith('/admin/events') ? from : '/admin/events';
}

export default function EditEventPage() {
  const { eventId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const backTo = listUrl(location.state);
  const showToast = useToast();
  const { refreshCities } = useCity();
  const { data: event, error, isLoading, reload } = useAsync(() => eventService.getEvent(eventId), [eventId]);
  usePageMeta({ title: event ? `Edit ${event.name}` : 'Edit event', noindex: true });

  async function handleSubmit(changes) {
    const updated = await eventService.updateEvent(eventId, changes);
    if ('city' in changes) refreshCities();
    showToast({ title: 'Changes saved', description: updated.name });
    navigate(backTo);
  }

  let content;
  if (isLoading && !event) content = <Spinner label="Loading event" />;
  else if (error && !event) {
    content =
      error.response?.status === 404 ? (
        <EmptyState
          icon={CalendarX2}
          title="Event not found"
          description="It may have been deleted."
          action={<Button to={backTo}>Back to events</Button>}
        />
      ) : (
        <ErrorState title="We couldn’t load this event" error={error} onRetry={reload} />
      );
  } else {
    content = (
      <>
        <div className="mt-4 mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Edit event</h1>
            <p className="mt-1 text-sm text-muted">
              <span className="font-mono text-ink">{event.code}</span> · Only the fields you change are saved.
            </p>
          </div>
          <Button to={`/events/${event.id}`} variant="secondary" size="sm" className="self-start sm:self-auto">
            <ExternalLink aria-hidden="true" className="size-4" />
            View on website
          </Button>
        </div>
        {/* Keyed so the form starts from the loaded event's values. */}
        <EventForm key={event.id} event={event} onSubmit={handleSubmit} onCancel={() => navigate(backTo)} submitLabel="Save changes" />
      </>
    );
  }

  return (
    <div>
      <BackLink to={backTo}>Manage events</BackLink>
      {content}
    </div>
  );
}

import { CalendarX2 } from 'lucide-react';
import { useNavigate, useParams } from 'react-router';
import EventForm from '../../components/admin/EventForm.jsx';
import BackLink from '../../components/layout/BackLink.jsx';
import Button from '../../components/ui/Button.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import ErrorState from '../../components/ui/ErrorState.jsx';
import Spinner from '../../components/ui/Spinner.jsx';
import useAsync from '../../hooks/useAsync.js';
import useCity from '../../hooks/useCity.js';
import useDocumentTitle from '../../hooks/useDocumentTitle.js';
import useToast from '../../hooks/useToast.js';
import * as eventService from '../../services/eventService.js';

export default function EditEventPage() {
  const { eventId } = useParams();
  const navigate = useNavigate();
  const showToast = useToast();
  const { refreshCities } = useCity();
  const { data: event, error, isLoading, reload } = useAsync(() => eventService.getEvent(eventId), [eventId]);
  useDocumentTitle(event ? `Edit ${event.name}` : 'Edit event');

  async function handleSubmit(changes) {
    const updated = await eventService.updateEvent(eventId, changes);
    if ('city' in changes) refreshCities();
    showToast({ title: 'Changes saved', description: updated.name });
    navigate('/admin/events');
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
          action={<Button to="/admin/events">Back to events</Button>}
        />
      ) : (
        <ErrorState title="We couldn’t load this event" error={error} onRetry={reload} />
      );
  } else {
    content = (
      <>
        <h1 className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl">Edit event</h1>
        <p className="mt-1 mb-8 text-sm text-muted">Only the fields you change are saved.</p>
        {/* Keyed so the form starts from the loaded event's values. */}
        <EventForm key={event.id} event={event} onSubmit={handleSubmit} onCancel={() => navigate('/admin/events')} submitLabel="Save changes" />
      </>
    );
  }

  return (
    <div>
      <BackLink to="/admin/events">Events</BackLink>
      {content}
    </div>
  );
}

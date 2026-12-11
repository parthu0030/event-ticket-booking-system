import { useNavigate } from 'react-router';
import EventForm from '../../components/admin/EventForm.jsx';
import BackLink from '../../components/layout/BackLink.jsx';
import useCity from '../../hooks/useCity.js';
import useDocumentTitle from '../../hooks/useDocumentTitle.js';
import useToast from '../../hooks/useToast.js';
import * as eventService from '../../services/eventService.js';

export default function CreateEventPage() {
  useDocumentTitle('Create event');
  const navigate = useNavigate();
  const showToast = useToast();
  const { refreshCities } = useCity();

  async function handleSubmit(payload) {
    const created = await eventService.createEvent(payload);
    refreshCities();
    showToast({ title: 'Event created', description: created.name });
    navigate('/admin/events');
  }

  return (
    <div>
      <BackLink to="/admin/events">Events</BackLink>
      <h1 className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl">Create event</h1>
      <p className="mt-1 mb-8 text-sm text-muted">The event goes on sale as soon as it is created.</p>
      <EventForm onSubmit={handleSubmit} onCancel={() => navigate('/admin/events')} submitLabel="Create event" />
    </div>
  );
}

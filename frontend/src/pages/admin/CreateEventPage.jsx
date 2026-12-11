import { useNavigate } from 'react-router';
import EventForm from '../../components/admin/EventForm.jsx';
import BackLink from '../../components/layout/BackLink.jsx';
import useCity from '../../hooks/useCity.js';
import usePageMeta from '../../hooks/usePageMeta.js';
import useToast from '../../hooks/useToast.js';
import * as eventService from '../../services/eventService.js';

export default function CreateEventPage() {
  usePageMeta({ title: 'Create event', noindex: true });
  const navigate = useNavigate();
  const showToast = useToast();
  const { refreshCities } = useCity();

  async function handleSubmit(payload) {
    const created = await eventService.createEvent(payload);
    refreshCities();
    showToast({ title: 'Event created', description: `${created.name} is now on sale.` });
    // Open the list on the new event, so it is easy to find, view or edit.
    navigate(`/admin/events?q=${encodeURIComponent(created.code)}`);
  }

  return (
    <div>
      <BackLink to="/admin/events">Manage events</BackLink>
      <h1 className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl">Create event</h1>
      <p className="mt-1 mb-8 text-sm text-muted">
        The event goes on sale on the website as soon as it is created. Every field is required unless marked optional.
      </p>
      <EventForm onSubmit={handleSubmit} onCancel={() => navigate('/admin/events')} submitLabel="Create event" />
    </div>
  );
}

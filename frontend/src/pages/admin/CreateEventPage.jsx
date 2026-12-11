import { CalendarPlus } from 'lucide-react';
import BackLink from '../../components/BackLink.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import useDocumentTitle from '../../hooks/useDocumentTitle.js';

export default function CreateEventPage() {
  useDocumentTitle('Create event');

  return (
    <>
      <BackLink to="/admin/events">Back to events</BackLink>
      <div className="mt-8">
        <PageHeader
          eyebrow="Admin"
          title="Create event"
          description="Add a new event with its schedule, venue, pricing and seats."
        />
      </div>
      <div className="mt-10">
        <EmptyState
          icon={CalendarPlus}
          title="Event form coming next"
          description="The create event form will be connected with the events API."
        />
      </div>
    </>
  );
}

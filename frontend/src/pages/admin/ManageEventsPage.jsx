import { CalendarDays, Plus } from 'lucide-react';
import Button from '../../components/Button.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import useDocumentTitle from '../../hooks/useDocumentTitle.js';

export default function ManageEventsPage() {
  useDocumentTitle('Manage events');

  return (
    <>
      <PageHeader
        eyebrow="Admin"
        title="Manage events"
        description="Create, update and remove events, and add seats."
        actions={
          <Button to="/admin/events/new">
            <Plus aria-hidden="true" className="size-4" strokeWidth={1.5} />
            New event
          </Button>
        }
      />
      <div className="mt-10">
        <EmptyState
          icon={CalendarDays}
          title="No events to manage yet"
          description="Events will be listed here once the events API is connected."
        />
      </div>
    </>
  );
}

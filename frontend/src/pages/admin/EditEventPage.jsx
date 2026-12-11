import { PencilLine } from 'lucide-react';
import { useParams } from 'react-router';
import BackLink from '../../components/BackLink.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import useDocumentTitle from '../../hooks/useDocumentTitle.js';

export default function EditEventPage() {
  const { eventId } = useParams();
  useDocumentTitle('Edit event');

  return (
    <>
      <BackLink to="/admin/events">Back to events</BackLink>
      <div className="mt-8">
        <PageHeader
          eyebrow="Admin"
          title="Edit event"
          description={`Update details or add seats for event ${eventId}.`}
        />
      </div>
      <div className="mt-10">
        <EmptyState
          icon={PencilLine}
          title="Edit form coming next"
          description="The edit event form will be connected with the events API."
        />
      </div>
    </>
  );
}

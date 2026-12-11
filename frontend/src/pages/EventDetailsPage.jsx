import { Ticket } from 'lucide-react';
import { useParams } from 'react-router';
import BackLink from '../components/BackLink.jsx';
import Container from '../components/Container.jsx';
import EmptyState from '../components/EmptyState.jsx';
import PageHeader from '../components/PageHeader.jsx';
import useDocumentTitle from '../hooks/useDocumentTitle.js';

export default function EventDetailsPage() {
  const { eventId } = useParams();
  useDocumentTitle('Event details');

  return (
    <Container className="py-12 sm:py-16">
      <BackLink to="/">All events</BackLink>
      <div className="mt-8">
        <PageHeader eyebrow="Event" title="Event details" description={`Event ID: ${eventId}`} />
      </div>
      <div className="mt-10">
        <EmptyState
          icon={Ticket}
          title="Event details are on their way"
          description="Event information, seat availability and ticket booking will appear here once the events API is connected."
        />
      </div>
    </Container>
  );
}

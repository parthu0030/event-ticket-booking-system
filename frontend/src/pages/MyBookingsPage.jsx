import { Ticket } from 'lucide-react';
import Container from '../components/Container.jsx';
import EmptyState from '../components/EmptyState.jsx';
import PageHeader from '../components/PageHeader.jsx';
import useDocumentTitle from '../hooks/useDocumentTitle.js';

export default function MyBookingsPage() {
  useDocumentTitle('My bookings');

  return (
    <Container className="py-12 sm:py-16">
      <PageHeader
        eyebrow="Account"
        title="My bookings"
        description="Your upcoming and past bookings, with the option to cancel."
      />
      <div className="mt-10">
        <EmptyState
          icon={Ticket}
          title="Bookings are on their way"
          description="Your booking history will appear here once the bookings API is connected."
        />
      </div>
    </Container>
  );
}

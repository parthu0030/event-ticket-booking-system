import { UserRound } from 'lucide-react';
import Container from '../components/Container.jsx';
import EmptyState from '../components/EmptyState.jsx';
import PageHeader from '../components/PageHeader.jsx';
import useDocumentTitle from '../hooks/useDocumentTitle.js';

export default function ProfilePage() {
  useDocumentTitle('Profile');

  return (
    <Container className="py-12 sm:py-16">
      <PageHeader eyebrow="Account" title="Profile" description="Your account details." />
      <div className="mt-10">
        <EmptyState
          icon={UserRound}
          title="Profile details are on their way"
          description="Your name, email and role will appear here once authentication is connected."
        />
      </div>
    </Container>
  );
}

import { Compass } from 'lucide-react';
import Container from '../components/layout/Container.jsx';
import Button from '../components/ui/Button.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import useDocumentTitle from '../hooks/useDocumentTitle.js';

export default function NotFoundPage() {
  useDocumentTitle('Page not found');

  return (
    <Container className="py-16 sm:py-24">
      <EmptyState
        icon={Compass}
        title="Page not found"
        description="The page you are looking for does not exist or may have moved."
        action={
          <>
            <Button to="/">Back to home</Button>
            <Button to="/events" variant="secondary">
              Explore events
            </Button>
          </>
        }
      />
    </Container>
  );
}

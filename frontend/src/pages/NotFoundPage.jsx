import Button from '../components/Button.jsx';
import Container from '../components/Container.jsx';
import useDocumentTitle from '../hooks/useDocumentTitle.js';

export default function NotFoundPage() {
  useDocumentTitle('Page not found');

  return (
    <Container className="py-24 sm:py-32">
      <p className="text-xs font-medium uppercase tracking-[0.14em] text-muted">404</p>
      <h1 className="mt-3 text-4xl font-semibold tracking-tight">Page not found</h1>
      <p className="mt-3 max-w-md text-muted">
        The page you are looking for does not exist or may have moved.
      </p>
      <Button to="/" className="mt-8">
        Back to events
      </Button>
    </Container>
  );
}

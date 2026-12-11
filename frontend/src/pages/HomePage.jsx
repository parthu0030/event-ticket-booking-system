import { CalendarDays } from 'lucide-react';
import Container from '../components/Container.jsx';
import EmptyState from '../components/EmptyState.jsx';
import useDocumentTitle from '../hooks/useDocumentTitle.js';

export default function HomePage() {
  useDocumentTitle();

  return (
    <>
      <section className="border-b border-line">
        <Container className="py-20 sm:py-28">
          <h1 className="max-w-3xl text-4xl font-semibold leading-[1.05] tracking-tight sm:text-6xl">
            Find something worth gathering for.
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted">
            Concerts, conferences, workshops and screenings. Browse upcoming events and reserve
            your seats in a few clicks.
          </p>
        </Container>
      </section>

      <Container className="py-12 sm:py-16">
        <h2 className="mb-6 text-xs font-medium uppercase tracking-[0.14em] text-muted">
          Upcoming events
        </h2>
        <EmptyState
          icon={CalendarDays}
          title="Events are on their way"
          description="Upcoming events will be listed here once the events API is connected."
        />
      </Container>
    </>
  );
}

import Container from './Container.jsx';

const currentYear = new Date().getFullYear();

export default function Footer() {
  return (
    <footer className="border-t border-line">
      <Container className="flex flex-col gap-2 py-8 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
        <p>© {currentYear} Gather</p>
        <p>Event Ticket Booking System</p>
      </Container>
    </footer>
  );
}

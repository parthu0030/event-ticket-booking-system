import { Link } from 'react-router';
import useAuth from '../../hooks/useAuth.js';
import { SOCIAL_LINKS } from '../../utils/siteConfig.js';
import Container from './Container.jsx';
import Wordmark from './Wordmark.jsx';

const currentYear = new Date().getFullYear();

const COLUMNS = [
  {
    title: 'Explore',
    links: [
      { to: '/events', label: 'Explore events' },
      { to: '/events?category=Music', label: 'Music' },
      { to: '/events?category=Comedy', label: 'Comedy' },
      { to: '/events?category=Sports', label: 'Sports' },
      { to: '/events?category=Workshops', label: 'Workshops' },
      { to: '/events?category=Technology', label: 'Technology' },
    ],
  },
  {
    title: 'Your account',
    links: [
      { to: '/my-bookings', label: 'My bookings' },
      { to: '/profile', label: 'Profile', signedIn: true },
      { to: '/login', label: 'Log in', signedIn: false },
      { to: '/register', label: 'Create an account', signedIn: false },
    ],
  },
  {
    title: 'Gather',
    links: [
      { to: '/about', label: 'About' },
      { to: '/contact', label: 'Contact' },
      { to: '/terms', label: 'Terms of use' },
      { to: '/privacy', label: 'Privacy policy' },
    ],
  },
];

const socialLinks = SOCIAL_LINKS.filter((link) => link.href);

export default function Footer() {
  const { status, isAuthenticated } = useAuth();
  // Links marked signedIn: true/false only show to signed-in/signed-out visitors, and
  // neither shows while an earlier session is still being checked.
  const visible = (link) =>
    link.signedIn === undefined || (status !== 'loading' && link.signedIn === isAuthenticated);

  return (
    <footer className="border-t border-line bg-white">
      <Container className="grid grid-cols-2 gap-x-6 gap-y-10 py-12 sm:py-14 md:grid-cols-3 lg:grid-cols-[1.6fr_1fr_1fr_1fr]">
        <div className="col-span-2 max-w-xs md:col-span-3 lg:col-span-1">
          <Wordmark className="text-2xl" />
          <p className="mt-3 text-sm leading-relaxed text-muted">
            Concerts, comedy, sport, workshops and more. Find what’s on near you and book your seats in a few steps.
          </p>
          {socialLinks.length > 0 && (
            <ul className="mt-5 flex flex-wrap gap-x-4 gap-y-2 text-sm">
              {socialLinks.map((link) => (
                <li key={link.label}>
                  <a href={link.href} target="_blank" rel="noreferrer" className="text-muted hover:text-ink">
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>

        {COLUMNS.map((column) => (
          <nav key={column.title} aria-label={column.title}>
            <h2 className="text-sm font-semibold">{column.title}</h2>
            <ul className="mt-3 space-y-1 sm:mt-4 sm:space-y-1.5">
              {column.links.filter(visible).map((link) => (
                <li key={link.label}>
                  <Link to={link.to} className="inline-block py-1.5 text-sm text-muted transition-colors hover:text-ink sm:py-1">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </Container>
      <div className="border-t border-line">
        <Container className="flex flex-col gap-3 py-6 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {currentYear} Gather · Prices in Indian rupees (₹)
          </p>
          <nav aria-label="Legal" className="-my-2 flex gap-5">
            <Link to="/terms" className="py-2 hover:text-ink">
              Terms
            </Link>
            <Link to="/privacy" className="py-2 hover:text-ink">
              Privacy
            </Link>
            <Link to="/contact" className="py-2 hover:text-ink">
              Contact
            </Link>
          </nav>
        </Container>
      </div>
    </footer>
  );
}

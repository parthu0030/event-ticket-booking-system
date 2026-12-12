import { Compass, Heart, House, LayoutDashboard, Search, Ticket, UserRound } from 'lucide-react';
import { useEffect, useState } from 'react';
import { NavLink } from 'react-router';
import useAuth from '../../hooks/useAuth.js';
import SearchDialog from '../search/SearchDialog.jsx';
import Button from '../ui/Button.jsx';
import CityPicker from './CityPicker.jsx';
import Container from './Container.jsx';
import ProfileMenu from './ProfileMenu.jsx';
import Wordmark from './Wordmark.jsx';

const NAV_LINKS = [
  { to: '/', label: 'Home', icon: House, end: true },
  { to: '/events', label: 'Explore events', icon: Compass },
  { to: '/for-you', label: 'For You', icon: Heart },
  { to: '/my-bookings', label: 'My bookings', icon: Ticket },
];

function tabClass({ isActive }) {
  return [
    'relative flex h-11 shrink-0 items-center gap-2 text-sm font-medium transition-colors',
    'focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ink',
    isActive
      ? 'text-ink after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:origin-left after:animate-grow-x after:rounded-full after:bg-accent'
      : 'text-muted hover:text-ink',
  ].join(' ');
}

function isTypingTarget(element) {
  return element instanceof HTMLElement && (element.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(element.tagName));
}

// Two rows: brand, location, search and account on top; section tabs underneath.
// The tab row scrolls sideways on narrow screens, so it doubles as the mobile menu.
export default function Navbar() {
  const { status, isAuthenticated, isAdmin } = useAuth();
  const [searchOpen, setSearchOpen] = useState(false);
  const links = isAdmin ? [...NAV_LINKS, { to: '/admin', label: 'Admin', icon: LayoutDashboard }] : NAV_LINKS;

  // "/" (outside text fields) and Ctrl/⌘+K open search from anywhere.
  useEffect(() => {
    function handleKeyDown(event) {
      const slash = event.key === '/' && !event.ctrlKey && !event.metaKey && !event.altKey && !isTypingTarget(event.target);
      const commandK = event.key.toLowerCase() === 'k' && (event.ctrlKey || event.metaKey);
      if ((slash || commandK) && !document.querySelector('dialog[open]')) {
        event.preventDefault();
        setSearchOpen(true);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <header className="sticky top-0 z-40 bg-white">
      <div className="border-b border-line">
        <Container className="flex h-14 items-center gap-2 sm:h-[72px] sm:gap-5">
          <Wordmark className="text-xl sm:text-2xl" />
          <span aria-hidden="true" className="hidden h-9 w-px bg-line sm:block" />
          <CityPicker className="max-w-[8.5rem] sm:max-w-[13rem]" />

          <div className="ml-auto flex items-center gap-1.5 sm:gap-3">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-haspopup="dialog"
              className="hidden h-11 w-[min(30rem,34vw)] items-center gap-3 rounded-xl border border-line bg-white px-4 text-left text-sm text-muted transition-colors hover:border-neutral-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink lg:flex"
            >
              <Search aria-hidden="true" className="size-[18px] shrink-0 text-muted" />
              <span className="min-w-0 flex-1 truncate">
                <span className="sr-only">Search events: </span>
                Search for events, venues or cities
              </span>
              <kbd aria-hidden="true" className="rounded border border-line px-1.5 font-sans text-xs text-muted">
                /
              </kbd>
            </button>
            <Button
              variant="ghost"
              size="icon"
              rounded="full"
              className="lg:hidden"
              onClick={() => setSearchOpen(true)}
              aria-label="Search events"
              aria-haspopup="dialog"
            >
              <Search aria-hidden="true" className="size-5" />
            </Button>

            {status === 'loading' && <div className="size-10" aria-hidden="true" />}
            {status !== 'loading' && isAuthenticated && <ProfileMenu />}
            {status !== 'loading' && !isAuthenticated && (
              <>
                <Button to="/login" variant="secondary" size="nav" rounded="full">
                  <UserRound aria-hidden="true" className="hidden size-4 min-[390px]:block" />
                  Log in
                </Button>
                <span className="hidden md:contents">
                  <Button to="/register" size="nav" rounded="full">
                    Sign up
                  </Button>
                </span>
              </>
            )}
          </div>
        </Container>

      </div>

      <nav aria-label="Primary" className="border-b border-line">
        <Container className="flex gap-6 overflow-x-auto scrollbar-none sm:gap-8">
          {links.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={tabClass}>
              <Icon aria-hidden="true" className="hidden size-4 sm:block" strokeWidth={1.75} />
              {label}
            </NavLink>
          ))}
        </Container>
      </nav>

      <SearchDialog open={searchOpen} onClose={() => setSearchOpen(false)} />
    </header>
  );
}

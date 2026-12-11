import { Compass, House, LayoutDashboard, Search, Ticket, UserRound, X } from 'lucide-react';
import { useState } from 'react';
import { NavLink } from 'react-router';
import useAuth from '../../hooks/useAuth.js';
import Button from '../ui/Button.jsx';
import Container from './Container.jsx';
import LocationSelector from './LocationSelector.jsx';
import ProfileMenu from './ProfileMenu.jsx';
import SearchForm from './SearchForm.jsx';
import Wordmark from './Wordmark.jsx';

const NAV_LINKS = [
  { to: '/', label: 'Home', icon: House, end: true },
  { to: '/events', label: 'Explore events', icon: Compass },
  { to: '/bookings', label: 'My bookings', icon: Ticket },
];

function tabClass({ isActive }) {
  return [
    'relative flex h-11 shrink-0 items-center gap-2 text-sm font-medium transition-colors',
    'focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ink',
    isActive
      ? 'text-ink after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:rounded-full after:bg-accent'
      : 'text-muted hover:text-ink',
  ].join(' ');
}

// Two rows: brand, location, search and account on top; section tabs underneath.
// The tab row scrolls sideways on narrow screens, so it doubles as the mobile menu.
export default function Navbar() {
  const { status, isAuthenticated, isAdmin } = useAuth();
  const [searchOpen, setSearchOpen] = useState(false);
  const links = isAdmin ? [...NAV_LINKS, { to: '/admin', label: 'Admin', icon: LayoutDashboard }] : NAV_LINKS;

  return (
    <header className="sticky top-0 z-40 bg-white">
      <div className="border-b border-line">
        <Container className="flex h-14 items-center gap-2 sm:h-[72px] sm:gap-5">
          <Wordmark className="text-[22px] sm:text-2xl" />
          <span aria-hidden="true" className="hidden h-9 w-px bg-line sm:block" />
          <LocationSelector variant="header" className="max-w-[8.5rem] sm:max-w-[13rem]" />

          <div className="ml-auto flex items-center gap-1.5 sm:gap-3">
            <SearchForm className="hidden w-[min(30rem,34vw)] lg:block" />
            <Button
              variant="ghost"
              size="icon"
              rounded="full"
              className="lg:hidden"
              onClick={() => setSearchOpen((current) => !current)}
              aria-label={searchOpen ? 'Close search' : 'Search events'}
              aria-expanded={searchOpen}
            >
              {searchOpen ? <X aria-hidden="true" className="size-5" /> : <Search aria-hidden="true" className="size-5" />}
            </Button>

            {status === 'loading' && <div className="size-10" aria-hidden="true" />}
            {status !== 'loading' && isAuthenticated && <ProfileMenu />}
            {status !== 'loading' && !isAuthenticated && (
              <>
                <Button to="/login" variant="secondary" size="nav" rounded="full">
                  <UserRound aria-hidden="true" className="size-4" />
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

        {searchOpen && (
          <Container className="pb-3 lg:hidden">
            <SearchForm autoFocus onSubmitted={() => setSearchOpen(false)} />
          </Container>
        )}
      </div>

      <nav aria-label="Primary" className="border-b border-line">
        <Container className="flex gap-6 overflow-x-auto scrollbar-none sm:gap-8">
          {links.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={tabClass} onClick={() => setSearchOpen(false)}>
              <Icon aria-hidden="true" className="hidden size-4 sm:block" strokeWidth={1.75} />
              {label}
            </NavLink>
          ))}
        </Container>
      </nav>
    </header>
  );
}

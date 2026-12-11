import { Link, NavLink } from 'react-router';
import Button from './Button.jsx';
import Container from './Container.jsx';

function navLinkClass({ isActive }) {
  return `text-sm transition-colors ${isActive ? 'text-ink' : 'text-muted hover:text-ink'}`;
}

export default function Navbar() {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-canvas">
      <Container className="flex h-16 items-center justify-between">
        <div className="flex items-center gap-10">
          <Link to="/" className="text-lg font-semibold tracking-tight">
            Gather
          </Link>
          <nav aria-label="Primary" className="hidden items-center gap-6 sm:flex">
            <NavLink to="/" end className={navLinkClass}>
              Events
            </NavLink>
          </nav>
        </div>

        <div className="flex items-center gap-5">
          <NavLink to="/login" className={navLinkClass}>
            Log in
          </NavLink>
          <Button to="/register" size="sm">
            Sign up
          </Button>
        </div>
      </Container>
    </header>
  );
}

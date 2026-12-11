import { ChevronDown, LayoutDashboard, LogOut, Ticket, UserRound } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router';
import useAuth from '../../hooks/useAuth.js';
import useToast from '../../hooks/useToast.js';
import { getErrorMessage } from '../../utils/errors.js';
import Badge from '../ui/Badge.jsx';

function initials(name) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
}

const itemClass =
  'flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm hover:bg-subtle focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink disabled:cursor-not-allowed disabled:opacity-60';

// Account dropdown in the navbar. A disclosure (button plus panel of links) rather than an
// ARIA menu, so Tab moves through it as usual; Esc closes it and returns focus to the button.
export default function ProfileMenu() {
  const { user, isAdmin, logout } = useAuth();
  const showToast = useToast();
  const [open, setOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const containerRef = useRef(null);
  const buttonRef = useRef(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) return undefined;

    function handlePointerDown(event) {
      if (!containerRef.current?.contains(event.target)) setOpen(false);
    }
    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
      }
    }

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  // Close once keyboard focus leaves the menu (clicks outside are handled above).
  function handleBlur(event) {
    if (event.relatedTarget && !containerRef.current?.contains(event.relatedTarget)) setOpen(false);
  }

  async function handleLogout() {
    setIsLoggingOut(true);
    try {
      // Clears the session cookie on the server, then the signed-in state, then goes home.
      await logout();
      showToast({ title: 'You’re logged out' });
    } catch (error) {
      // The cookie could not be cleared, so the user is still signed in. Say so.
      setIsLoggingOut(false);
      showToast({ title: 'We couldn’t log you out', description: getErrorMessage(error), tone: 'error' });
    }
  }

  const firstName = user.name.split(' ')[0];

  return (
    <div ref={containerRef} className="relative" onBlur={handleBlur}>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={`Account menu for ${user.name}`}
        className="flex items-center gap-2 rounded-full border border-line bg-white py-1 pr-2.5 pl-1 transition-colors hover:border-neutral-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
      >
        <span
          aria-hidden="true"
          className="flex size-8 items-center justify-center rounded-full bg-ink text-xs font-semibold text-white"
        >
          {initials(user.name)}
        </span>
        <span className="hidden max-w-28 truncate text-sm font-medium sm:block">{firstName}</span>
        <ChevronDown
          aria-hidden="true"
          className={`size-4 text-muted transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div
          id={panelId}
          className="absolute right-0 z-50 mt-2 w-64 rounded-xl border border-line bg-white p-2 shadow-raised"
        >
          <div className="border-b border-line px-3 pt-2 pb-3">
            <div className="flex items-center justify-between gap-2">
              <p className="truncate text-sm font-semibold">{user.name}</p>
              {isAdmin && <Badge tone="dark">Admin</Badge>}
            </div>
            <p className="truncate text-sm text-muted">{user.email}</p>
          </div>
          <ul className="py-2">
            <li>
              <Link to="/my-bookings" className={itemClass} onClick={() => setOpen(false)}>
                <Ticket aria-hidden="true" className="size-4 text-muted" />
                My bookings
              </Link>
            </li>
            <li>
              <Link to="/profile" className={itemClass} onClick={() => setOpen(false)}>
                <UserRound aria-hidden="true" className="size-4 text-muted" />
                Profile
              </Link>
            </li>
            {isAdmin && (
              <li>
                <Link to="/admin" className={itemClass} onClick={() => setOpen(false)}>
                  <LayoutDashboard aria-hidden="true" className="size-4 text-muted" />
                  Admin dashboard
                </Link>
              </li>
            )}
          </ul>
          <div className="border-t border-line pt-2">
            <button type="button" onClick={handleLogout} disabled={isLoggingOut} className={itemClass}>
              <LogOut aria-hidden="true" className="size-4 text-muted" />
              {isLoggingOut ? 'Logging out…' : 'Log out'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

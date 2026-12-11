import { ChevronDown, LayoutDashboard, LogOut, Ticket, UserRound } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import useAuth from '../../hooks/useAuth.js';

function initials(name) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
}

export default function ProfileMenu() {
  const { user, isAdmin, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) return undefined;

    function handlePointerDown(event) {
      if (!menuRef.current?.contains(event.target)) setOpen(false);
    }
    function handleKeyDown(event) {
      if (event.key === 'Escape') setOpen(false);
    }

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  function handleLogout() {
    setOpen(false);
    logout();
    navigate('/');
  }

  const itemClass = 'flex items-center gap-3 rounded-lg px-3 py-2 text-sm hover:bg-subtle';

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="flex items-center gap-2 rounded-full border border-line bg-white py-1 pr-2.5 pl-1 transition-colors hover:border-neutral-400"
      >
        <span className="flex size-8 items-center justify-center rounded-full bg-ink text-xs font-semibold text-white">
          {initials(user.name)}
        </span>
        <span className="hidden max-w-28 truncate text-sm font-medium sm:block">{user.name.split(' ')[0]}</span>
        <ChevronDown aria-hidden="true" className="size-4 text-muted" />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 z-50 mt-2 w-64 rounded-xl border border-line bg-white p-2 shadow-raised"
        >
          <div className="border-b border-line px-3 pt-2 pb-3">
            <p className="truncate text-sm font-semibold">{user.name}</p>
            <p className="truncate text-sm text-muted">{user.email}</p>
          </div>
          <div className="py-2" onClick={() => setOpen(false)}>
            <Link role="menuitem" to="/profile" className={itemClass}>
              <UserRound aria-hidden="true" className="size-4 text-muted" />
              Profile
            </Link>
            <Link role="menuitem" to="/bookings" className={itemClass}>
              <Ticket aria-hidden="true" className="size-4 text-muted" />
              My bookings
            </Link>
            {isAdmin && (
              <Link role="menuitem" to="/admin" className={itemClass}>
                <LayoutDashboard aria-hidden="true" className="size-4 text-muted" />
                Admin dashboard
              </Link>
            )}
          </div>
          <div className="border-t border-line pt-2">
            <button type="button" role="menuitem" onClick={handleLogout} className={`${itemClass} w-full`}>
              <LogOut aria-hidden="true" className="size-4 text-muted" />
              Log out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

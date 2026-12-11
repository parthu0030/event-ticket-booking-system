import { ArrowUpRight, CalendarDays, CalendarPlus, LayoutDashboard, LogOut } from 'lucide-react';
import { Link, useLocation } from 'react-router';
import useLogout from '../../hooks/useLogout.js';

// There is no Bookings item: the API has no admin endpoint for listing bookings.
const ITEMS = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, isActive: (path) => path === '/admin' },
  {
    to: '/admin/events',
    label: 'Manage events',
    icon: CalendarDays,
    // Also active while editing an event.
    isActive: (path) => path.startsWith('/admin/events') && path !== '/admin/events/new',
  },
  { to: '/admin/events/new', label: 'Create event', icon: CalendarPlus, isActive: (path) => path === '/admin/events/new' },
];

const itemClass =
  'flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink disabled:cursor-not-allowed disabled:opacity-60';

// The admin navigation, shown in the sidebar on large screens and in a drawer on small ones.
// `onNavigate` lets the drawer close when a link is chosen.
export default function AdminNav({ onNavigate }) {
  const { pathname } = useLocation();
  const { logout, isLoggingOut } = useLogout();
  const path = pathname.replace(/\/+$/, '') || '/';

  return (
    <nav aria-label="Admin" className="flex h-full flex-col">
      <ul className="space-y-1">
        {ITEMS.map(({ to, label, icon: Icon, isActive }) => {
          const active = isActive(path);
          return (
            <li key={to}>
              <Link
                to={to}
                onClick={onNavigate}
                aria-current={active ? 'page' : undefined}
                className={`${itemClass} ${active ? 'bg-ink text-white' : 'text-ink hover:bg-subtle'}`}
              >
                <Icon aria-hidden="true" className={`size-4 ${active ? 'text-white' : 'text-muted'}`} />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>

      <ul className="mt-auto space-y-1 border-t border-line pt-4">
        <li>
          <Link to="/" onClick={onNavigate} className={`${itemClass} text-ink hover:bg-subtle`}>
            <ArrowUpRight aria-hidden="true" className="size-4 text-muted" />
            Back to website
          </Link>
        </li>
        <li>
          <button type="button" onClick={logout} disabled={isLoggingOut} className={`${itemClass} text-ink hover:bg-subtle`}>
            <LogOut aria-hidden="true" className="size-4 text-muted" />
            {isLoggingOut ? 'Logging out…' : 'Log out'}
          </button>
        </li>
      </ul>
    </nav>
  );
}

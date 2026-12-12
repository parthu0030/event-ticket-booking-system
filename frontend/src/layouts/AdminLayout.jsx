import { Menu } from 'lucide-react';
import { Suspense, useState } from 'react';
import { Link, Outlet } from 'react-router';
import AdminNav from '../components/admin/AdminNav.jsx';
import PageTransition from '../components/layout/PageTransition.jsx';
import ProfileMenu from '../components/layout/ProfileMenu.jsx';
import Dialog from '../components/ui/Dialog.jsx';
import Spinner from '../components/ui/Spinner.jsx';
import useAuth from '../hooks/useAuth.js';

function Brand() {
  return (
    <Link to="/admin" className="flex shrink-0 items-center gap-2" aria-label="Gather Admin overview">
      <span className="text-xl font-semibold tracking-tight">
        gather<span className="text-accent">.</span>
      </span>
      <span className="rounded-md bg-ink px-1.5 py-0.5 text-[11px] font-semibold tracking-wide text-white uppercase">
        Admin
      </span>
    </Link>
  );
}

// The admin area's own shell: a header with the signed-in administrator, a sidebar on
// large screens and the same navigation in a drawer below 1024 px.
export default function AdminLayout() {
  const { user } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = () => setMenuOpen(false);

  return (
    <div className="min-h-screen bg-canvas">
      <a
        href="#admin-main"
        className="sr-only z-50 rounded-lg bg-ink px-4 py-2 text-sm text-white focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>

      <header className="sticky top-0 z-30 border-b border-line bg-white">
        <div className="flex h-16 items-center gap-3 px-4 sm:px-6">
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-haspopup="dialog"
            aria-label="Open admin menu"
            className="-ml-1.5 inline-flex size-10 items-center justify-center rounded-lg text-ink hover:bg-subtle focus-visible:outline-2 focus-visible:outline-ink lg:hidden"
          >
            <Menu aria-hidden="true" className="size-5" />
          </button>
          <Brand />
          <div className="ml-auto flex min-w-0 items-center gap-3">
            <div className="hidden min-w-0 text-right sm:block">
              <p className="truncate text-sm font-medium">{user.name}</p>
              <p className="truncate text-xs text-muted">Administrator · {user.email}</p>
            </div>
            <ProfileMenu compact />
          </div>
        </div>
      </header>

      <div className="lg:grid lg:grid-cols-[13rem_minmax(0,1fr)]">
        <aside className="hidden border-r border-line bg-white lg:block">
          <div className="sticky top-16 h-[calc(100dvh-4rem)] overflow-y-auto p-3">
            <AdminNav />
          </div>
        </aside>
        <main id="admin-main" className="min-w-0 px-4 py-6 sm:px-6 lg:py-8">
          <div className="mx-auto max-w-7xl">
            {/* Each admin page is loaded on demand; the header and sidebar stay in place meanwhile. */}
            <PageTransition>
              <Suspense fallback={<Spinner label="Loading page" />}>
                <Outlet />
              </Suspense>
            </PageTransition>
          </div>
        </main>
      </div>

      <Dialog open={menuOpen} onClose={closeMenu} title="Gather Admin" variant="drawer">
        <div className="h-[calc(100dvh-8rem)]">
          <AdminNav onNavigate={closeMenu} />
        </div>
      </Dialog>
    </div>
  );
}

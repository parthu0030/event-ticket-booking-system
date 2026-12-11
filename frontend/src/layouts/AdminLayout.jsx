import { Plus } from 'lucide-react';
import { NavLink, Outlet } from 'react-router';
import Container from '../components/layout/Container.jsx';
import Button from '../components/ui/Button.jsx';

function tabClass({ isActive }) {
  return `-mb-px border-b-2 py-3 text-sm font-medium transition-colors ${
    isActive ? 'border-ink text-ink' : 'border-transparent text-muted hover:text-ink'
  }`;
}

export default function AdminLayout() {
  return (
    <Container className="py-8 sm:py-10">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-line">
        <nav aria-label="Admin" className="flex gap-7">
          <NavLink to="/admin" end className={tabClass}>
            Overview
          </NavLink>
          <NavLink to="/admin/events" end className={tabClass}>
            Events
          </NavLink>
        </nav>
        <Button to="/admin/events/new" size="sm" className="mb-2.5">
          <Plus aria-hidden="true" className="size-4" />
          Create event
        </Button>
      </div>
      <Outlet />
    </Container>
  );
}

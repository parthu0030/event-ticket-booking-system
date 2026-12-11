import { NavLink, Outlet } from 'react-router';
import Container from '../components/Container.jsx';

function tabClass({ isActive }) {
  return `-mb-px border-b py-3 transition-colors ${
    isActive ? 'border-ink text-ink' : 'border-transparent text-muted hover:text-ink'
  }`;
}

export default function AdminLayout() {
  return (
    <Container className="py-12 sm:py-16">
      <nav aria-label="Admin" className="mb-10 flex gap-8 border-b border-line text-sm">
        <NavLink to="/admin" end className={tabClass}>
          Dashboard
        </NavLink>
        <NavLink to="/admin/events" className={tabClass}>
          Events
        </NavLink>
      </nav>
      <Outlet />
    </Container>
  );
}

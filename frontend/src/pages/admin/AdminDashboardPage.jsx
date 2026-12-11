import { LayoutDashboard } from 'lucide-react';
import EmptyState from '../../components/EmptyState.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import useDocumentTitle from '../../hooks/useDocumentTitle.js';

export default function AdminDashboardPage() {
  useDocumentTitle('Admin dashboard');

  return (
    <>
      <PageHeader eyebrow="Admin" title="Dashboard" description="An overview of events and bookings." />
      <div className="mt-10">
        <EmptyState
          icon={LayoutDashboard}
          title="Nothing to report yet"
          description="Event and booking summaries will appear here once the events and bookings APIs are connected."
        />
      </div>
    </>
  );
}

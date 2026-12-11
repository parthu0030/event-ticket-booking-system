import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router';

export default function BackLink({ to, children }) {
  return (
    <Link to={to} className="-my-2.5 inline-flex items-center gap-2 py-2.5 text-sm text-muted transition-colors hover:text-ink">
      <ArrowLeft aria-hidden="true" className="size-4" />
      {children}
    </Link>
  );
}

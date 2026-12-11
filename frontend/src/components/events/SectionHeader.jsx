import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router';

// `children` renders extra controls (such as rail arrows) next to the "View all" link.
export default function SectionHeader({ id, title, description, linkTo, linkLabel = 'View all', children }) {
  return (
    <div className="mb-5 flex items-end justify-between gap-4 sm:mb-6">
      <div className="min-w-0">
        <h2 id={id} className="text-2xl font-bold tracking-tight sm:text-[28px]">
          {title}
        </h2>
        {description && <p className="mt-1 text-sm text-muted">{description}</p>}
      </div>
      {(linkTo || children) && (
        <div className="flex shrink-0 items-center gap-4">
          {linkTo && (
            <Link to={linkTo} className="-my-2.5 inline-flex items-center gap-1.5 py-2.5 text-sm font-medium text-ink hover:text-accent">
              {linkLabel}
              <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          )}
          {children}
        </div>
      )}
    </div>
  );
}

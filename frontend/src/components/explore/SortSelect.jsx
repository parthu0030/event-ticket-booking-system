import { ArrowUpDown, ChevronDown } from 'lucide-react';
import { useId } from 'react';
import { SORT_OPTIONS } from '../../utils/exploreFilters.js';

// A native select, so phones show their own picker.
export default function SortSelect({ value, onChange, options = SORT_OPTIONS, className = '' }) {
  const id = useId();
  return (
    <div className={`flex min-w-0 items-center gap-2.5 ${className}`}>
      <label htmlFor={id} className="sr-only text-sm whitespace-nowrap text-muted lg:not-sr-only">
        Sort by
      </label>
      <div className="relative min-w-0 flex-1 sm:w-56 sm:flex-none">
        <ArrowUpDown aria-hidden="true" className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted" />
        <select
          id={id}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="h-11 w-full appearance-none truncate rounded-xl border border-line bg-white pr-8 pl-8 text-sm font-medium transition-colors hover:border-neutral-400 focus:border-ink focus:ring-2 focus:ring-ink/10 focus:outline-none lg:h-10"
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown aria-hidden="true" className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-muted" />
      </div>
    </div>
  );
}

import { Search } from 'lucide-react';
import { useId, useState } from 'react';
import { useNavigate } from 'react-router';

// Navbar search. Submitting opens Explore with the query.
export default function SearchForm({ className = '', autoFocus = false, onSubmitted }) {
  const [query, setQuery] = useState('');
  const navigate = useNavigate();
  const id = useId();

  function handleSubmit(event) {
    event.preventDefault();
    const q = query.trim();
    navigate(q ? `/events?q=${encodeURIComponent(q)}` : '/events');
    setQuery('');
    onSubmitted?.();
  }

  return (
    <form role="search" onSubmit={handleSubmit} className={`relative ${className}`}>
      <label htmlFor={id} className="sr-only">
        Search events
      </label>
      <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-4 size-[18px] -translate-y-1/2 text-muted" />
      <input
        id={id}
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Search for events, venues or cities"
        autoFocus={autoFocus}
        className="h-11 w-full rounded-xl border border-line bg-white pr-4 pl-11 text-sm placeholder:text-neutral-400 transition-colors hover:border-neutral-400 focus:border-ink focus:ring-2 focus:ring-ink/10 focus:outline-none"
      />
    </form>
  );
}

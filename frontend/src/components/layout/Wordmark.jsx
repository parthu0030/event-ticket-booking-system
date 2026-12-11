import { Link } from 'react-router';

// `className` sets the size (text-xl by default), so callers never stack two text sizes.
export default function Wordmark({ className = 'text-xl' }) {
  return (
    <Link to="/" className={`shrink-0 font-semibold tracking-tight ${className}`} aria-label="Gather home">
      gather<span className="text-accent">.</span>
    </Link>
  );
}

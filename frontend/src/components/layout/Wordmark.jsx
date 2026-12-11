import { Link } from 'react-router';

export default function Wordmark({ className = '' }) {
  return (
    <Link to="/" className={`text-xl font-semibold tracking-tight ${className}`} aria-label="Gather home">
      gather<span className="text-accent">.</span>
    </Link>
  );
}

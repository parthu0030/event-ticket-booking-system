// Callers may set their own rounded-* class; the default radius applies otherwise.
export default function Skeleton({ className = '' }) {
  const radius = /\brounded(-|\b)/.test(className) ? '' : 'rounded-lg';
  return <div aria-hidden="true" className={`animate-pulse bg-neutral-200/70 ${radius} ${className}`} />;
}

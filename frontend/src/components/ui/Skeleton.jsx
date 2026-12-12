// Callers may set their own rounded-* class; the default radius applies otherwise.
// A light sheen sweeps across while loading; visitors who prefer reduced motion get a
// gentle pulse instead.
export default function Skeleton({ className = '' }) {
  const radius = /\brounded(-|\b)/.test(className) ? '' : 'rounded-lg';
  return (
    <div aria-hidden="true" className={`relative overflow-hidden bg-neutral-200/70 motion-reduce:animate-pulse ${radius} ${className}`}>
      <span className="absolute inset-0 hidden bg-linear-to-r from-transparent via-white/55 to-transparent motion-safe:block motion-safe:animate-shimmer" />
    </div>
  );
}

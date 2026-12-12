import { LoaderCircle } from 'lucide-react';
import { Link } from 'react-router';

const VARIANTS = {
  primary: 'bg-ink text-white hover:bg-neutral-800',
  accent: 'bg-accent text-white hover:bg-accent-hover',
  secondary: 'border border-line bg-white text-ink hover:border-neutral-400',
  ghost: 'text-ink hover:bg-subtle',
  danger: 'border border-line bg-white text-accent hover:border-accent hover:bg-accent-soft',
};

const RADII = { lg: 'rounded-lg', xl: 'rounded-xl', full: 'rounded-full' };

const SIZES = {
  sm: 'h-10 px-3.5 text-sm sm:h-9',
  md: 'h-11 px-5 text-sm',
  lg: 'h-12 px-6 text-base',
  xl: 'h-13 px-8 text-base',
  nav: 'h-10 px-4 text-sm',
  toolbar: 'h-11 px-4 text-sm',
  icon: 'size-10',
};

// Renders a <Link> when `to` is given, otherwise a <button>.
export default function Button({
  to,
  variant = 'primary',
  size = 'md',
  rounded = 'lg',
  align = 'center',
  loading = false,
  disabled = false,
  className = '',
  children,
  ...props
}) {
  const classes = [
    // `transition` uses the site's motion tokens (index.css); the press is a small, quick scale.
    'group/button inline-flex shrink-0 items-center gap-2 font-medium whitespace-nowrap transition motion-safe:active:scale-[0.98]',
    align === 'start' ? 'justify-start' : 'justify-center',
    RADII[rounded],
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink',
    'disabled:cursor-not-allowed disabled:opacity-50',
    VARIANTS[variant],
    SIZES[size],
    className,
  ].join(' ');

  if (to) {
    return (
      <Link to={to} className={classes} {...props}>
        {children}
      </Link>
    );
  }

  return (
    <button
      type="button"
      className={classes}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading && <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />}
      {children}
    </button>
  );
}

import { Link } from 'react-router';

const variants = {
  primary: 'bg-ink text-white hover:bg-neutral-700',
  secondary: 'border border-line bg-white text-ink hover:border-ink',
};

const sizes = {
  sm: 'h-9 px-4',
  md: 'h-11 px-6',
};

// Renders a <Link> when `to` is given, otherwise a <button>.
export default function Button({ to, variant = 'primary', size = 'md', className = '', ...props }) {
  const classes = [
    'inline-flex items-center justify-center gap-2 text-sm font-medium transition-colors',
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink',
    'disabled:pointer-events-none disabled:opacity-50',
    variants[variant],
    sizes[size],
    className,
  ].join(' ');

  if (to) {
    return <Link to={to} className={classes} {...props} />;
  }

  return <button type="button" className={classes} {...props} />;
}

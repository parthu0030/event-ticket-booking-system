const SIZES = { md: 'h-10 px-4', sm: 'h-9 px-3' };

// A toggle chip. Pass `selected` for on/off filters (sets aria-pressed); omit it for
// plain action chips such as "Filters".
export default function FilterChip({ selected, icon: Icon, size = 'md', className = '', children, ...props }) {
  return (
    <button
      type="button"
      aria-pressed={selected === undefined ? undefined : selected}
      className={`inline-flex shrink-0 items-center gap-2 rounded-xl border text-sm font-medium whitespace-nowrap transition motion-safe:active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${SIZES[size]} ${
        selected ? 'border-ink bg-ink text-white' : 'border-line bg-white text-ink hover:border-neutral-400'
      } ${className}`}
      {...props}
    >
      {Icon && <Icon aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.75} />}
      {children}
    </button>
  );
}

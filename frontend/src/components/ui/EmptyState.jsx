// `headingLevel={1}` when the empty state is the whole page, such as a 404.
export default function EmptyState({ icon: Icon, title, description, action, headingLevel = 2, className = '' }) {
  const Heading = `h${headingLevel}`;
  return (
    <div
      className={`flex animate-rise flex-col items-center rounded-xl border border-line bg-white px-6 py-14 text-center ${className}`}
    >
      {Icon && (
        <span className="flex size-12 items-center justify-center rounded-full bg-subtle">
          <Icon aria-hidden="true" className="size-5 text-muted" strokeWidth={1.75} />
        </span>
      )}
      <Heading className="mt-4 text-base font-semibold">{title}</Heading>
      {description && <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-muted">{description}</p>}
      {action && <div className="mt-6 flex flex-wrap justify-center gap-3">{action}</div>}
    </div>
  );
}

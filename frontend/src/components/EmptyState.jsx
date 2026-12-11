export default function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center border border-line bg-white px-6 py-16 text-center">
      {Icon && <Icon aria-hidden="true" className="size-6 text-muted" strokeWidth={1.5} />}
      <h2 className="mt-4 text-base font-medium">{title}</h2>
      {description && (
        <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">{description}</p>
      )}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

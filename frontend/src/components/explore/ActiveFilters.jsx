import { X } from 'lucide-react';

// The filters in use, each removable on its own, plus "Clear all".
// chips: [{ key, label }]; onRemove receives the chip's key.
export default function ActiveFilters({ chips, onRemove, onClearAll, className = '' }) {
  if (chips.length === 0) return null;

  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`}>
      <span className="sr-only">Active filters:</span>
      {chips.map((chip) => (
        <span
          key={chip.key}
          className="inline-flex h-8 max-w-full items-center gap-1 rounded-full border border-accent/15 bg-accent-soft pr-1 pl-3 text-sm font-medium text-ink"
        >
          <span className="truncate">{chip.label}</span>
          <button
            type="button"
            onClick={() => onRemove(chip.key)}
            className="flex size-6 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:bg-white hover:text-ink focus-visible:outline-2 focus-visible:outline-ink"
            aria-label={`Remove filter: ${chip.label}`}
          >
            <X aria-hidden="true" className="size-3.5" />
          </button>
        </span>
      ))}
      <button
        type="button"
        onClick={onClearAll}
        className="ml-1 inline-flex h-8 items-center text-sm font-medium text-muted underline-offset-4 hover:text-ink hover:underline"
      >
        Clear all
      </button>
    </div>
  );
}

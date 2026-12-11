import { Minus, Plus } from 'lucide-react';

// Whole numbers between `min` and `max` only; the buttons disable at the limits.
export default function QuantitySelector({ value, onChange, min = 1, max, disabled = false, size = 'md' }) {
  const buttonSize = size === 'sm' ? 'size-10' : 'size-11';
  const buttonClass = `flex ${buttonSize} items-center justify-center rounded-lg border border-line bg-white transition-colors hover:border-ink disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-line`;

  return (
    <div className="flex items-center gap-2" role="group" aria-label="Number of tickets">
      <button
        type="button"
        className={buttonClass}
        onClick={() => onChange(value - 1)}
        disabled={disabled || value <= min}
        aria-label="Remove one ticket"
      >
        <Minus aria-hidden="true" className="size-4" />
      </button>
      <output aria-live="polite" className="w-8 text-center text-base font-semibold tabular-nums">
        {value}
      </output>
      <button
        type="button"
        className={buttonClass}
        onClick={() => onChange(value + 1)}
        disabled={disabled || value >= max}
        aria-label="Add one ticket"
      >
        <Plus aria-hidden="true" className="size-4" />
      </button>
    </div>
  );
}

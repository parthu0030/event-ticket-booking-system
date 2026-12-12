import { Minus, Plus } from 'lucide-react';
import { useState } from 'react';

// Whole numbers between `min` and `max` only; the buttons disable at the limits.
// The new number slides in from the direction it moved: from below for more, above for fewer.
export default function QuantitySelector({ value, onChange, min = 1, max, disabled = false, size = 'md' }) {
  const [direction, setDirection] = useState(1);
  const buttonSize = size === 'sm' ? 'size-10' : 'size-11';
  const buttonClass = `flex ${buttonSize} items-center justify-center rounded-lg border border-line bg-white transition hover:border-ink motion-safe:active:scale-90 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-line`;

  function step(by) {
    setDirection(by);
    onChange(value + by);
  }

  return (
    <div className="flex items-center gap-2" role="group" aria-label="Number of tickets">
      <button
        type="button"
        className={buttonClass}
        onClick={() => step(-1)}
        disabled={disabled || value <= min}
        aria-label="Remove one ticket"
      >
        <Minus aria-hidden="true" className="size-4" />
      </button>
      <output aria-live="polite" className="w-8 overflow-hidden text-center text-base font-semibold tabular-nums">
        <span key={value} className="inline-block animate-tick" style={{ '--tick-direction': direction }}>
          {value}
        </span>
      </output>
      <button
        type="button"
        className={buttonClass}
        onClick={() => step(1)}
        disabled={disabled || value >= max}
        aria-label="Add one ticket"
      >
        <Plus aria-hidden="true" className="size-4" />
      </button>
    </div>
  );
}

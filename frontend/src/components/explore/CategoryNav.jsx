import { LayoutGrid } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { CATEGORIES } from '../../utils/categories.js';

const OPTIONS = [{ name: '', label: 'All', icon: LayoutGrid }, ...CATEGORIES.map(({ name, icon }) => ({ name, label: name, icon }))];

// Category tabs for Explore. The active one gets the same red underline as the navbar
// tabs. On small screens the row scrolls sideways and keeps the active tab in view.
export default function CategoryNav({ value, onChange }) {
  const trackRef = useRef(null);

  useEffect(() => {
    const track = trackRef.current;
    const active = track?.querySelector('[aria-pressed="true"]');
    if (!track || !active || track.scrollWidth <= track.clientWidth) return;
    const left = active.offsetLeft - (track.clientWidth - active.offsetWidth) / 2;
    track.scrollTo({ left: Math.max(0, left) });
  }, [value]);

  return (
    <div className="-mx-4 border-b border-line sm:-mx-6 lg:mx-0">
      <div
        ref={trackRef}
        role="group"
        aria-label="Categories"
        className="relative flex gap-1 overflow-x-auto px-2 scrollbar-none sm:px-4 lg:px-0"
      >
        {OPTIONS.map(({ name, label, icon: Icon }) => {
          const active = value === name;
          return (
            <button
              key={label}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(name)}
              className={`relative flex h-12 shrink-0 items-center gap-2 px-3 text-sm font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ink ${
                active
                  ? 'text-ink after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:rounded-full after:bg-accent'
                  : 'text-muted hover:text-ink'
              }`}
            >
              <Icon aria-hidden="true" className={`size-4 shrink-0 ${active ? 'text-accent' : ''}`} strokeWidth={1.75} />
              {label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

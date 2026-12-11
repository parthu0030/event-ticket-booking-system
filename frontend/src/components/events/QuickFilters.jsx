import { ChevronDown, SlidersHorizontal } from 'lucide-react';
import { CATEGORIES } from '../../utils/categories.js';
import { DATE_PRESETS } from '../../utils/dateRanges.js';
import FilterChip from '../ui/FilterChip.jsx';

const QUICK_DATES = DATE_PRESETS.filter((preset) => ['today', 'tomorrow', 'weekend'].includes(preset.value));

// Scrollable row of one-tap filters: date shortcuts and categories (tap again to clear).
// When `onOpenFilters` is given, a "Filters" chip opens the full filter panel.
export default function QuickFilters({ filters, onChange, onOpenFilters, activeCount = 0 }) {
  const customDates = Boolean(filters.from || filters.to);

  return (
    <div
      role="group"
      aria-label="Quick filters"
      className="-mx-4 flex gap-2.5 overflow-x-auto px-4 pb-1 scrollbar-none sm:-mx-6 sm:px-6 lg:mx-0 lg:flex-wrap lg:px-0"
    >
      {onOpenFilters && (
        <FilterChip icon={SlidersHorizontal} onClick={onOpenFilters} aria-haspopup="dialog">
          Filters
          {activeCount > 0 && (
            <span className="flex size-5 items-center justify-center rounded-full bg-accent text-[11px] font-semibold text-white">
              {activeCount}
            </span>
          )}
          <ChevronDown aria-hidden="true" className="size-4 text-muted" />
        </FilterChip>
      )}
      {QUICK_DATES.map((preset) => (
        <FilterChip
          key={preset.value}
          selected={!customDates && filters.date === preset.value}
          onClick={() => onChange({ date: filters.date === preset.value ? '' : preset.value, from: '', to: '' })}
        >
          {preset.label}
        </FilterChip>
      ))}
      <span aria-hidden="true" className="my-2 w-px shrink-0 bg-line" />
      {CATEGORIES.map(({ name, icon }) => (
        <FilterChip
          key={name}
          icon={icon}
          selected={filters.category === name}
          onClick={() => onChange({ category: filters.category === name ? '' : name })}
        >
          {name}
        </FilterChip>
      ))}
    </div>
  );
}

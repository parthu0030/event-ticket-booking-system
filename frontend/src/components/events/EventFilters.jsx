import { CATEGORIES } from '../../utils/categories.js';
import { DATE_PRESETS } from '../../utils/dateRanges.js';
import { PRICE_RANGES } from '../../utils/priceRanges.js';
import LocationSelector from '../layout/LocationSelector.jsx';
import { fieldControl } from '../ui/fieldUtils.js';

function OptionButton({ selected, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm transition-colors ${
        selected ? 'bg-ink font-medium text-white' : 'text-ink hover:bg-subtle'
      }`}
    >
      {children}
    </button>
  );
}

function FilterGroup({ title, children }) {
  return (
    <div className="border-t border-line pt-5 first:border-t-0 first:pt-0">
      <fieldset>
        <legend className="mb-3 text-sm font-semibold">{title}</legend>
        {children}
      </fieldset>
    </div>
  );
}

// `filters` holds the URL-backed values; `onChange` receives a partial update.
export default function EventFilters({ filters, onChange }) {
  const customDates = Boolean(filters.from || filters.to);

  return (
    <div className="space-y-6">
      <FilterGroup title="Category">
        <div className="space-y-0.5">
          <OptionButton selected={!filters.category} onClick={() => onChange({ category: '' })}>
            All categories
          </OptionButton>
          {CATEGORIES.map(({ name, icon: Icon }) => (
            <OptionButton key={name} selected={filters.category === name} onClick={() => onChange({ category: name })}>
              <Icon aria-hidden="true" className="size-4 opacity-70" strokeWidth={1.75} />
              {name}
            </OptionButton>
          ))}
        </div>
      </FilterGroup>

      <FilterGroup title="Date">
        <div className="space-y-0.5">
          {DATE_PRESETS.map((preset) => (
            <OptionButton
              key={preset.value || 'any'}
              selected={!customDates && filters.date === preset.value}
              onClick={() => onChange({ date: preset.value, from: '', to: '' })}
            >
              {preset.label}
            </OptionButton>
          ))}
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <label className="text-xs text-muted">
            From
            <input
              type="date"
              value={filters.from}
              max={filters.to || undefined}
              onChange={(event) => onChange({ from: event.target.value, date: '' })}
              className={`mt-1 h-10 px-2.5 ${fieldControl()}`}
            />
          </label>
          <label className="text-xs text-muted">
            To
            <input
              type="date"
              value={filters.to}
              min={filters.from || undefined}
              onChange={(event) => onChange({ to: event.target.value, date: '' })}
              className={`mt-1 h-10 px-2.5 ${fieldControl()}`}
            />
          </label>
        </div>
      </FilterGroup>

      <FilterGroup title="Location">
        <LocationSelector fullWidth />
      </FilterGroup>

      <FilterGroup title="Price">
        <div className="space-y-0.5">
          {PRICE_RANGES.map((range) => (
            <OptionButton
              key={range.value || 'any'}
              selected={filters.price === range.value}
              onClick={() => onChange({ price: range.value })}
            >
              {range.label}
            </OptionButton>
          ))}
        </div>
      </FilterGroup>
    </div>
  );
}

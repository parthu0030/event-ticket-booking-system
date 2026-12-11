import { useId, useState } from 'react';
import { CATEGORIES } from '../../utils/categories.js';
import { DATE_PRESETS, toDateInputValue } from '../../utils/dateRanges.js';
import { PRICE_SHORTCUTS } from '../../utils/priceRanges.js';
import LocationSelector from '../layout/LocationSelector.jsx';
import FilterChip from '../ui/FilterChip.jsx';
import { fieldControl } from '../ui/fieldUtils.js';

const DATE_CHOICES = [...DATE_PRESETS, { value: 'day', label: 'Pick a date' }, { value: 'range', label: 'Date range' }];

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

function FieldLabel({ label, children }) {
  return (
    <label className="block min-w-0 text-xs font-medium text-muted">
      {label}
      <span className="relative mt-1 block">{children}</span>
    </label>
  );
}

function ErrorText({ id, children }) {
  if (!children) return null;
  return (
    <p id={id} role="alert" className="mt-2 text-xs font-medium text-accent">
      {children}
    </p>
  );
}

// The Explore filter panel (desktop sidebar and mobile drawer). It edits a draft;
// the page applies it when the user presses "Apply filters".
// draft: { city, category, minPrice, maxPrice, date: { mode, day, from, to } }
export default function EventFilters({ draft, errors = {}, onChange }) {
  const id = useId();
  // Earliest selectable date; only upcoming events can be found anyway.
  const [today] = useState(() => toDateInputValue(new Date()));
  const { date } = draft;
  const setDate = (changes) => onChange({ date: { ...date, ...changes } });
  // Switching between "Pick a date" and "Date range" keeps the date already chosen.
  function chooseDateMode(mode) {
    if (mode === 'range' && date.mode === 'day' && date.day) setDate({ mode, from: date.day, to: date.day });
    else if (mode === 'day' && date.mode === 'range' && date.from) setDate({ mode, day: date.from });
    else setDate({ mode });
  }
  const dateErrorId = `${id}-date-error`;
  const priceErrorId = `${id}-price-error`;

  return (
    <div className="space-y-6">
      <FilterGroup title="Location">
        <LocationSelector value={draft.city} onChange={(city) => onChange({ city })} />
      </FilterGroup>

      <FilterGroup title="Date">
        <div className="flex flex-wrap gap-2">
          {DATE_CHOICES.map((choice) => (
            <FilterChip
              key={choice.value || 'any'}
              size="sm"
              selected={date.mode === choice.value}
              onClick={() => chooseDateMode(choice.value)}
            >
              {choice.label}
            </FilterChip>
          ))}
        </div>
        {date.mode === 'day' && (
          <div className="mt-3">
            <FieldLabel label="Event date">
              <input
                type="date"
                value={date.day}
                min={today}
                onChange={(event) => setDate({ day: event.target.value })}
                className={`h-10 px-2.5 ${fieldControl()}`}
              />
            </FieldLabel>
          </div>
        )}
        {date.mode === 'range' && (
          <div className="mt-3 grid grid-cols-2 gap-2">
            <FieldLabel label="From">
              <input
                type="date"
                value={date.from}
                min={today}
                max={date.to || undefined}
                onChange={(event) => setDate({ from: event.target.value })}
                aria-invalid={errors.date ? true : undefined}
                aria-describedby={errors.date ? dateErrorId : undefined}
                className={`h-10 px-2.5 ${fieldControl(Boolean(errors.date))}`}
              />
            </FieldLabel>
            <FieldLabel label="To">
              <input
                type="date"
                value={date.to}
                min={date.from || today}
                onChange={(event) => setDate({ to: event.target.value })}
                aria-invalid={errors.date ? true : undefined}
                aria-describedby={errors.date ? dateErrorId : undefined}
                className={`h-10 px-2.5 ${fieldControl(Boolean(errors.date))}`}
              />
            </FieldLabel>
          </div>
        )}
        <ErrorText id={dateErrorId}>{errors.date}</ErrorText>
      </FilterGroup>

      <FilterGroup title="Ticket price">
        <div className="grid grid-cols-2 gap-2">
          {[
            { key: 'minPrice', label: 'Minimum', placeholder: '0' },
            { key: 'maxPrice', label: 'Maximum', placeholder: 'Any' },
          ].map(({ key, label, placeholder }) => (
            <FieldLabel key={key} label={label}>
              <span aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm text-muted">
                ₹
              </span>
              <input
                type="text"
                inputMode="numeric"
                autoComplete="off"
                maxLength={7}
                placeholder={placeholder}
                value={draft[key]}
                onChange={(event) => onChange({ [key]: event.target.value.trim() })}
                aria-invalid={errors.price ? true : undefined}
                aria-describedby={errors.price ? priceErrorId : undefined}
                className={`h-10 pr-3 pl-7 ${fieldControl(Boolean(errors.price))}`}
              />
            </FieldLabel>
          ))}
        </div>
        <ErrorText id={priceErrorId}>{errors.price}</ErrorText>
        <div className="mt-3 flex flex-wrap gap-2">
          {PRICE_SHORTCUTS.map((shortcut) => (
            <FilterChip
              key={shortcut.label}
              size="sm"
              selected={draft.minPrice === shortcut.minPrice && draft.maxPrice === shortcut.maxPrice}
              onClick={() => onChange({ minPrice: shortcut.minPrice, maxPrice: shortcut.maxPrice })}
            >
              {shortcut.label}
            </FilterChip>
          ))}
        </div>
      </FilterGroup>

      <FilterGroup title="Category">
        <div className="flex flex-wrap gap-2">
          <FilterChip size="sm" selected={!draft.category} onClick={() => onChange({ category: '' })}>
            All categories
          </FilterChip>
          {CATEGORIES.map(({ name, icon }) => (
            <FilterChip key={name} size="sm" icon={icon} selected={draft.category === name} onClick={() => onChange({ category: name })}>
              {name}
            </FilterChip>
          ))}
        </div>
      </FilterGroup>
    </div>
  );
}

import { Search, SearchX, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import EventFilters from '../components/events/EventFilters.jsx';
import EventGrid from '../components/events/EventGrid.jsx';
import QuickFilters from '../components/events/QuickFilters.jsx';
import Container from '../components/layout/Container.jsx';
import Button from '../components/ui/Button.jsx';
import Dialog from '../components/ui/Dialog.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import ErrorState from '../components/ui/ErrorState.jsx';
import useAsync from '../hooks/useAsync.js';
import useCity from '../hooks/useCity.js';
import useDocumentTitle from '../hooks/useDocumentTitle.js';
import * as eventService from '../services/eventService.js';
import { CATEGORY_NAMES } from '../utils/categories.js';
import { DATE_PRESETS, rangeForCustomDates, rangeForPreset } from '../utils/dateRanges.js';
import { formatShortDate, pluralize } from '../utils/format.js';
import { findPriceRange } from '../utils/priceRanges.js';

const SEARCH_DELAY_MS = 300;
const FILTER_KEYS = ['q', 'category', 'date', 'from', 'to', 'price'];
const DATE_INPUT = /^\d{4}-\d{2}-\d{2}$/;

// Reads filters from the URL, ignoring values the API would reject.
function readFilters(searchParams) {
  const get = (key) => searchParams.get(key)?.trim() ?? '';
  const category = get('category');
  const date = get('date');
  const from = get('from');
  const to = get('to');
  const price = get('price');
  return {
    q: get('q').slice(0, 100),
    category: CATEGORY_NAMES.includes(category) ? category : '',
    date: DATE_PRESETS.some((preset) => preset.value === date) ? date : '',
    from: DATE_INPUT.test(from) ? from : '',
    to: DATE_INPUT.test(to) ? to : '',
    price: findPriceRange(price) ? price : '',
  };
}

function toSearchParams(filters, city) {
  const range = filters.from || filters.to ? rangeForCustomDates(filters.from, filters.to) : rangeForPreset(filters.date);
  const price = findPriceRange(filters.price);
  return {
    q: filters.q,
    category: filters.category,
    city,
    from: range?.from?.toISOString(),
    to: range?.to?.toISOString(),
    minPriceInPaise: price?.min,
    maxPriceInPaise: price?.max,
  };
}

function dateLabel(filters) {
  if (filters.from || filters.to) {
    const from = filters.from ? formatShortDate(`${filters.from}T00:00:00`) : 'Any date';
    const to = filters.to ? formatShortDate(`${filters.to}T00:00:00`) : 'later';
    return `${from} – ${to}`;
  }
  return DATE_PRESETS.find((preset) => preset.value === filters.date)?.label;
}

function RemovableChip({ label, onRemove }) {
  return (
    <span className="inline-flex h-8 items-center gap-1 rounded-full bg-subtle pr-1 pl-3 text-sm">
      {label}
      <button
        type="button"
        onClick={onRemove}
        className="flex size-6 items-center justify-center rounded-full text-muted hover:bg-neutral-200 hover:text-ink"
        aria-label={`Remove filter: ${label}`}
      >
        <X aria-hidden="true" className="size-3.5" />
      </button>
    </span>
  );
}

export default function ExploreEventsPage() {
  useDocumentTitle('Explore events');
  const [searchParams, setSearchParams] = useSearchParams();
  const { city, setCity } = useCity();
  const filters = readFilters(searchParams);
  const [filtersOpen, setFiltersOpen] = useState(false);

  // The search box updates the URL after a short pause in typing.
  const [queryInput, setQueryInput] = useState(filters.q);
  const [syncedQuery, setSyncedQuery] = useState(filters.q);
  const searchTimer = useRef(null);
  if (filters.q !== syncedQuery) {
    // The URL changed elsewhere (e.g. the navbar search): reflect it in the box.
    setSyncedQuery(filters.q);
    if (filters.q !== queryInput.trim()) setQueryInput(filters.q);
  }
  useEffect(() => () => clearTimeout(searchTimer.current), []);

  const updateFilters = useCallback(
    (changes, options) => {
      setSearchParams((current) => {
        const next = new URLSearchParams(current);
        for (const [key, value] of Object.entries(changes)) {
          if (value) next.set(key, value);
          else next.delete(key);
        }
        return next;
      }, options);
    },
    [setSearchParams],
  );

  function handleQueryChange(value) {
    setQueryInput(value);
    clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => updateFilters({ q: value.trim() }, { replace: true }), SEARCH_DELAY_MS);
  }

  function clearAll() {
    clearTimeout(searchTimer.current);
    setQueryInput('');
    updateFilters(Object.fromEntries(FILTER_KEYS.map((key) => [key, ''])));
    setCity('');
  }

  const { data, error, isLoading, reload } = useAsync(
    () => eventService.searchEvents(toSearchParams(filters, city)),
    [filters.q, filters.category, filters.date, filters.from, filters.to, filters.price, city],
  );
  const events = data ?? [];

  const activeChips = [
    filters.q && { key: 'q', label: `“${filters.q}”` },
    filters.category && { key: 'category', label: filters.category },
    (filters.date || filters.from || filters.to) && { key: 'date', label: dateLabel(filters) },
    filters.price && { key: 'price', label: findPriceRange(filters.price).label },
    city && { key: 'city', label: city },
  ].filter(Boolean);

  function removeChip(key) {
    if (key === 'q') handleQueryChange('');
    else if (key === 'city') setCity('');
    else if (key === 'date') updateFilters({ date: '', from: '', to: '' });
    else updateFilters({ [key]: '' });
  }
  const panelFilterCount = activeChips.filter((chip) => chip.key !== 'q').length;

  let results;
  if (error) {
    results = <ErrorState title="We couldn’t load events" error={error} onRetry={reload} />;
  } else if (isLoading && !data) {
    results = <EventGrid events={[]} isLoading />;
  } else if (events.length === 0) {
    results = (
      <EmptyState
        icon={SearchX}
        title="No events match your search"
        description={
          activeChips.length > 0
            ? 'Try a different search term, or remove some filters to see more events.'
            : 'There are no upcoming events right now. Check back soon.'
        }
        action={
          activeChips.length > 0 && (
            <Button variant="secondary" onClick={clearAll}>
              Clear all filters
            </Button>
          )
        }
      />
    );
  } else {
    results = <EventGrid events={events} />;
  }

  return (
    <Container className="py-8 sm:py-10">
      <header>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Explore events</h1>
        <p className="mt-2 text-base text-muted">
          Search upcoming events by name, venue, category or city.
        </p>
      </header>

      <form role="search" className="mt-6" onSubmit={(event) => event.preventDefault()}>
        <label htmlFor="explore-search" className="sr-only">
          Search events
        </label>
        <div className="relative">
          <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted" />
          <input
            id="explore-search"
            type="search"
            value={queryInput}
            onChange={(event) => handleQueryChange(event.target.value)}
            placeholder="Try “jazz”, “Bengaluru” or “workshop”"
            maxLength={100}
            className="h-13 w-full rounded-xl border border-line bg-white pr-4 pl-12 text-base placeholder:text-neutral-400 transition-colors hover:border-neutral-400 focus:border-ink focus:ring-2 focus:ring-ink/10 focus:outline-none"
          />
        </div>
      </form>

      <div className="mt-5">
        <QuickFilters
          filters={filters}
          onChange={(changes) => updateFilters(changes)}
          onOpenFilters={() => setFiltersOpen(true)}
          activeCount={panelFilterCount}
        />
      </div>

      <div className="mt-6 flex min-h-8 flex-wrap items-center gap-2" aria-live="polite">
        <p className="mr-2 text-sm font-medium">
          {isLoading && !data ? 'Loading events…' : pluralize(events.length, 'event')}
          {city && <span className="font-normal text-muted"> in {city}</span>}
        </p>
        {activeChips.map((chip) => (
          <RemovableChip key={chip.key} label={chip.label} onRemove={() => removeChip(chip.key)} />
        ))}
        {activeChips.length > 0 && (
          <button type="button" onClick={clearAll} className="ml-1 text-sm font-medium text-muted underline-offset-4 hover:text-ink hover:underline">
            Clear all
          </button>
        )}
      </div>

      <div className={`mt-6 transition-opacity ${isLoading && data ? 'opacity-60' : ''}`}>{results}</div>

      <Dialog open={filtersOpen} onClose={() => setFiltersOpen(false)} title="Filters" variant="sheet" size="md">
        <EventFilters filters={filters} onChange={(changes) => updateFilters(changes)} />
        <div className="sticky bottom-0 -mx-6 mt-6 -mb-6 flex gap-2 border-t border-line bg-white px-6 py-4">
          <Button variant="secondary" className="flex-1" onClick={clearAll}>
            Clear all
          </Button>
          <Button className="flex-1" onClick={() => setFiltersOpen(false)}>
            {isLoading ? 'Show results' : `Show ${pluralize(events.length, 'event')}`}
          </Button>
        </div>
      </Dialog>
    </Container>
  );
}

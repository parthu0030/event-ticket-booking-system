import { CalendarX2, MapPin, Search, SearchX, SlidersHorizontal, Ticket, X } from 'lucide-react';
import { startTransition, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import EventFilters from '../components/events/EventFilters.jsx';
import EventGrid from '../components/events/EventGrid.jsx';
import ActiveFilters from '../components/explore/ActiveFilters.jsx';
import CategoryNav from '../components/explore/CategoryNav.jsx';
import SortSelect from '../components/explore/SortSelect.jsx';
import Container from '../components/layout/Container.jsx';
import Button from '../components/ui/Button.jsx';
import Dialog from '../components/ui/Dialog.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import ErrorState from '../components/ui/ErrorState.jsx';
import useAsync from '../hooks/useAsync.js';
import useCity from '../hooks/useCity.js';
import usePageMeta from '../hooks/usePageMeta.js';
import * as eventService from '../services/eventService.js';
import {
  DEFAULT_SORT,
  FILTER_KEYS,
  MAX_QUERY_LENGTH,
  PAGE_SIZE,
  RECOMMENDED_RULE,
  dateDraftFromFilters,
  dateDraftToFilters,
  dateFilterLabel,
  priceFilterLabel,
  readExploreState,
  sortEvents,
  toSearchParams,
  validateDraft,
} from '../utils/exploreFilters.js';
import { pluralize } from '../utils/format.js';
import { exploreTitle } from '../utils/seo.js';

const SEARCH_DELAY_MS = 300;
const CLEARED_FILTERS = Object.fromEntries(FILTER_KEYS.map((key) => [key, '']));
const sameValue = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// The values "Apply filters" writes, in a fixed key order so they compare reliably.
function filterValues({ city, category, minPrice, maxPrice, date, from, to }) {
  return { city, category, minPrice, maxPrice, date, from, to };
}

export default function ExploreEventsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { city, setCity } = useCity();
  const filters = readExploreState(searchParams);
  const { q, sort, page } = filters;
  // Only the category is part of the canonical URL: it makes a meaningful listing page, while
  // search text, dates, prices, sorting and paging are views of the same list.
  usePageMeta({
    title: exploreTitle({ category: filters.category, city }),
    description: `Browse upcoming ${filters.category ? `${filters.category} ` : ''}events${city ? ` in ${city}` : ''} on Gather. Filter by city, date and price, check seat availability and book tickets.`,
    path: filters.category ? `/events?category=${encodeURIComponent(filters.category)}` : '/events',
  });
  const [filtersOpen, setFiltersOpen] = useState(false);
  const resultsRef = useRef(null);
  const gridRef = useRef(null);
  const focusCardAt = useRef(null);

  // Any filter change starts again from the first page unless `keepPage` is set.
  const updateParams = useCallback(
    (changes, { keepPage = false, replace = false } = {}) => {
      setSearchParams(
        (current) => {
          const next = new URLSearchParams(current);
          for (const [key, value] of Object.entries(changes)) {
            if (value) next.set(key, value);
            else next.delete(key);
          }
          if (!keepPage) next.delete('page');
          return next;
        },
        { replace },
      );
    },
    [setSearchParams],
  );

  // ---- Search box: updates the URL after a short pause in typing, or at once on Enter.
  const [queryInput, setQueryInput] = useState(q);
  const [syncedQuery, setSyncedQuery] = useState(q);
  const searchTimer = useRef(null);
  if (q !== syncedQuery) {
    // The URL changed elsewhere (the navbar search, a chip, back/forward): show it in the box.
    setSyncedQuery(q);
    if (q !== queryInput.trim()) setQueryInput(q);
  }
  useEffect(() => () => clearTimeout(searchTimer.current), []);

  function handleQueryChange(value) {
    setQueryInput(value);
    clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => updateParams({ q: value.trim() }, { replace: true }), SEARCH_DELAY_MS);
  }

  function submitQuery(event) {
    event.preventDefault();
    clearTimeout(searchTimer.current);
    updateParams({ q: queryInput.trim() }, { replace: true });
  }

  function clearQuery() {
    clearTimeout(searchTimer.current);
    setQueryInput('');
    updateParams({ q: '' });
  }

  // ---- Filter panel draft. Edits stay local until "Apply filters". Each edit remembers the
  // applied value it started from; if that filter changes elsewhere (a category tab, a chip,
  // the navbar city picker), the panel shows the new value instead of the stale edit.
  const applied = {
    city: { city },
    category: { category: filters.category },
    price: { minPrice: filters.minPrice, maxPrice: filters.maxPrice },
    date: dateDraftFromFilters(filters),
  };
  const [edits, setEdits] = useState({});
  const draftGroup = (group) => {
    const edit = edits[group];
    return edit && sameValue(edit.base, applied[group]) ? edit.value : applied[group];
  };
  const draft = { ...draftGroup('city'), ...draftGroup('category'), ...draftGroup('price'), date: draftGroup('date') };
  const draftErrors = validateDraft(draft);
  const draftIsValid = Object.keys(draftErrors).length === 0;
  const draftValues = filterValues({ ...draft, ...dateDraftToFilters(draft.date) });
  const draftIsDirty = !sameValue(draftValues, filterValues({ ...filters, city }));

  function editDraft(changes) {
    const next = { ...edits };
    const set = (group, value) => {
      next[group] = { base: applied[group], value };
    };
    if ('city' in changes) set('city', { city: changes.city });
    if ('category' in changes) set('category', { category: changes.category });
    if ('minPrice' in changes || 'maxPrice' in changes) {
      set('price', { minPrice: changes.minPrice ?? draft.minPrice, maxPrice: changes.maxPrice ?? draft.maxPrice });
    }
    if ('date' in changes) set('date', changes.date);
    setEdits(next);
  }

  // The router applies URL changes as a transition. Changing the city in the same transition
  // lets React render both together, so the page sends one request instead of two.
  function updateWithCity(changes, nextCity) {
    startTransition(() => {
      updateParams(changes);
      if (nextCity !== city) setCity(nextCity);
    });
  }

  // Brings the top of the results back into view after filtering from further down the page.
  function revealResults() {
    const results = resultsRef.current;
    if (results && results.getBoundingClientRect().top < 0) results.scrollIntoView({ block: 'start' });
  }

  function applyDraft() {
    if (!draftIsValid) return;
    const { city: nextCity, ...urlFilters } = draftValues;
    updateWithCity(urlFilters, nextCity);
    setEdits({});
    setFiltersOpen(false);
    revealResults();
  }

  function closeDrawer() {
    setFiltersOpen(false);
    setEdits({}); // Closing the drawer without applying discards the changes.
  }

  function clearFilters() {
    updateWithCity(CLEARED_FILTERS, '');
    setEdits({});
  }

  function clearEverything() {
    clearTimeout(searchTimer.current);
    setQueryInput('');
    updateWithCity({ ...CLEARED_FILTERS, q: '' }, '');
    setEdits({});
  }

  // ---- Results. One request per change of search text, filters or city; sorting and
  // "Load more" work on the events already loaded (the API has no paging or sorting).
  const { data, error, isLoading, reload } = useAsync(
    () => eventService.searchEvents(toSearchParams(filters, city)),
    [q, filters.category, filters.date, filters.from, filters.to, filters.minPrice, filters.maxPrice, city],
  );
  const sorted = useMemo(() => (data ? sortEvents(data, sort) : []), [data, sort]);
  const visible = sorted.slice(0, page * PAGE_SIZE);
  const remaining = sorted.length - visible.length;

  function loadMore() {
    focusCardAt.current = visible.length;
    updateParams({ page: String(page + 1) }, { keepPage: true, replace: true });
  }

  // After "Load more", move focus to the first new card so keyboard users continue from there.
  useEffect(() => {
    if (focusCardAt.current === null) return;
    gridRef.current?.children[focusCardAt.current]?.focus();
    focusCardAt.current = null;
  }, [page]);

  // ---- Active filters.
  const dateLabel = dateFilterLabel(filters);
  const priceLabel = priceFilterLabel(filters);
  const chips = [
    q && { key: 'q', label: `“${q}”` },
    city && { key: 'city', label: city },
    filters.category && { key: 'category', label: filters.category },
    dateLabel && { key: 'date', label: dateLabel },
    priceLabel && { key: 'price', label: priceLabel },
  ].filter(Boolean);

  function removeChip(key) {
    if (key === 'q') clearQuery();
    else if (key === 'city') setCity('');
    else if (key === 'category') updateParams({ category: '' });
    else if (key === 'date') updateParams({ date: '', from: '', to: '' });
    else if (key === 'price') updateParams({ minPrice: '', maxPrice: '' });
  }
  const filterCount = chips.filter((chip) => chip.key !== 'q').length;
  const canClearFilters = filterCount > 0 || draftIsDirty;

  let countText = 'Loading events…';
  if (data) countText = pluralize(sorted.length, 'event');
  else if (error) countText = '';

  let results;
  if (error) {
    results = <ErrorState title="We couldn’t load events" error={error} onRetry={reload} />;
  } else if (!data) {
    results = <EventGrid layout="explore" events={[]} isLoading skeletonCount={6} />;
  } else if (sorted.length === 0) {
    results = q ? (
      <EmptyState
        icon={SearchX}
        title={`No results for “${q}”`}
        description={
          filterCount > 0
            ? 'Nothing matches this search with your filters. Try another word, or clear the filters.'
            : 'Check the spelling, or search for a venue, city or category instead.'
        }
        action={
          <>
            <Button variant="secondary" onClick={clearQuery}>
              Clear search
            </Button>
            {filterCount > 0 && <Button onClick={clearFilters}>Clear filters</Button>}
          </>
        }
      />
    ) : filterCount > 0 ? (
      <EmptyState
        icon={CalendarX2}
        title="No events match these filters"
        description="Try another date, price or city, or clear the filters to see every upcoming event."
        action={<Button onClick={clearFilters}>Clear filters</Button>}
      />
    ) : (
      <EmptyState
        icon={Ticket}
        title="No upcoming events yet"
        description="New events appear here as soon as they are published. Check back soon."
      />
    );
  } else {
    results = (
      <>
        <EventGrid layout="explore" events={visible} gridRef={gridRef} />
        {sorted.length > PAGE_SIZE && (
          <div className="mt-10 flex flex-col items-center gap-3">
            <p className="text-sm text-muted">
              Showing {visible.length} of {pluralize(sorted.length, 'event')}
            </p>
            <div className="h-1 w-48 overflow-hidden rounded-full bg-subtle" aria-hidden="true">
              <div className="h-full rounded-full bg-ink" style={{ width: `${(visible.length / sorted.length) * 100}%` }} />
            </div>
            {remaining > 0 && (
              <Button variant="secondary" size="lg" rounded="xl" className="mt-2" onClick={loadMore}>
                Load {Math.min(remaining, PAGE_SIZE)} more
              </Button>
            )}
          </div>
        )}
      </>
    );
  }

  return (
    <Container className="pt-6 pb-16 sm:pt-10">
      <header>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Explore events</h1>
        <p className="mt-1.5 text-base text-muted sm:mt-2">Find your next unforgettable experience.</p>

        <form role="search" onSubmit={submitQuery} className="mt-5 sm:mt-6">
          <label htmlFor="explore-search" className="sr-only">
            Search events
          </label>
          <div className="relative">
            <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted" />
            <input
              id="explore-search"
              type="search"
              enterKeyHint="search"
              autoComplete="off"
              value={queryInput}
              onChange={(event) => handleQueryChange(event.target.value)}
              placeholder="Search events, venues or cities"
              maxLength={MAX_QUERY_LENGTH}
              className={`h-12 w-full rounded-xl border border-line bg-white pl-12 text-base placeholder:text-neutral-500 transition-colors hover:border-neutral-400 focus:border-ink focus:ring-2 focus:ring-ink/10 focus:outline-none sm:h-13 [&::-webkit-search-cancel-button]:appearance-none ${queryInput ? 'pr-12' : 'pr-4'}`}
            />
            {queryInput && (
              <button
                type="button"
                onClick={clearQuery}
                aria-label="Clear search"
                className="absolute top-1/2 right-2 flex size-9 -translate-y-1/2 items-center justify-center rounded-lg text-muted transition-colors hover:bg-subtle hover:text-ink focus-visible:outline-2 focus-visible:outline-ink"
              >
                <X aria-hidden="true" className="size-4" />
              </button>
            )}
          </div>
        </form>

        <p className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm" aria-live="polite">
          <MapPin aria-hidden="true" className="size-4 text-accent" />
          <span className="font-semibold">
            <span className="sr-only">Location: </span>
            {city || 'All cities'}
          </span>
          {countText && (
            <>
              <span aria-hidden="true" className="text-neutral-300">
                ·
              </span>
              <span className="text-muted">{countText}</span>
            </>
          )}
        </p>
      </header>

      <div className="mt-5 sm:mt-6">
        <CategoryNav value={filters.category} onChange={(category) => updateParams({ category })} />
      </div>

      <div className="mt-6 lg:mt-8 lg:grid lg:grid-cols-[17rem_minmax(0,1fr)] lg:items-start lg:gap-10">
        <aside
          aria-labelledby="explore-filters-heading"
          className="hidden animate-rise rounded-2xl border border-line bg-white [animation-delay:80ms] lg:sticky lg:top-36 lg:flex lg:max-h-[calc(100dvh-10.5rem)] lg:flex-col"
        >
          <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
            <h2 id="explore-filters-heading" className="text-base font-semibold">
              Filters
            </h2>
            <button
              type="button"
              onClick={clearFilters}
              disabled={!canClearFilters}
              className="-my-2 py-2 text-sm font-medium text-muted underline-offset-4 transition-colors hover:text-ink hover:underline disabled:cursor-default disabled:opacity-40 disabled:hover:no-underline"
            >
              Clear all
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">
            <EventFilters draft={draft} errors={draftErrors} onChange={editDraft} />
          </div>
          <div className="border-t border-line p-4">
            <Button className="w-full" onClick={applyDraft} disabled={!draftIsDirty || !draftIsValid}>
              Apply filters
            </Button>
          </div>
        </aside>

        <section ref={resultsRef} aria-labelledby="explore-results-heading" className="min-w-0 scroll-mt-36">
          <h2 id="explore-results-heading" className="sr-only">
            Events
          </h2>
          <div className="flex items-center gap-2 lg:justify-between">
            <Button
              variant="secondary"
              size="toolbar"
              rounded="xl"
              className="lg:hidden"
              onClick={() => setFiltersOpen(true)}
              aria-haspopup="dialog"
            >
              <SlidersHorizontal aria-hidden="true" className="size-4" />
              Filters
              {filterCount > 0 && (
                <span className="flex size-5 items-center justify-center rounded-full bg-accent text-[11px] font-semibold text-white">
                  {filterCount}
                  <span className="sr-only"> active</span>
                </span>
              )}
            </Button>
            {sort === DEFAULT_SORT && (
              <p className="hidden text-sm text-muted lg:block">Recommended: {RECOMMENDED_RULE.toLowerCase()}</p>
            )}
            <SortSelect
              value={sort}
              onChange={(value) => updateParams({ sort: value === DEFAULT_SORT ? '' : value })}
              className="flex-1 sm:ml-auto sm:flex-none"
            />
          </div>
          {sort === DEFAULT_SORT && (
            <p className="mt-2 text-xs text-muted lg:hidden">Recommended: {RECOMMENDED_RULE.toLowerCase()}.</p>
          )}

          <ActiveFilters chips={chips} onRemove={removeChip} onClearAll={clearEverything} className="mt-4" />

          <div className={`mt-5 transition-opacity ${isLoading && data ? 'opacity-60' : ''}`} aria-busy={isLoading || undefined}>
            {results}
          </div>
        </section>
      </div>

      <Dialog open={filtersOpen} onClose={closeDrawer} title="Filters" variant="sheet" size="md">
        <EventFilters draft={draft} errors={draftErrors} onChange={editDraft} />
        <div className="sticky bottom-0 -mx-6 mt-6 -mb-6 flex gap-2 border-t border-line bg-white px-6 py-4">
          <Button variant="secondary" className="flex-1" onClick={clearFilters} disabled={!canClearFilters}>
            Clear all
          </Button>
          <Button className="flex-1" onClick={applyDraft} disabled={!draftIsValid}>
            Apply filters
          </Button>
        </div>
      </Dialog>
    </Container>
  );
}

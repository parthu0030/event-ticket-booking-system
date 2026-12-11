import { ArrowRight, CalendarSearch, CircleAlert, MapPin, Search, SearchX, X } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import useCity from '../../hooks/useCity.js';
import * as eventService from '../../services/eventService.js';
import { CATEGORIES } from '../../utils/categories.js';
import { formatDayAndTime, formatPrice, pluralize } from '../../utils/format.js';
import CategoryIcon from '../events/CategoryIcon.jsx';
import EventImage from '../events/EventImage.jsx';
import Skeleton from '../ui/Skeleton.jsx';

const MIN_QUERY_LENGTH = 2;
const SEARCH_DELAY_MS = 250;
const MAX_RESULTS = 6;

const exploreUrl = (query) => `/events?q=${encodeURIComponent(query)}`;

// Bolds the part of the event name that matches the query (the API also matches venue,
// category and city, so a result may have no highlighted text).
function Highlighted({ text, query }) {
  const start = text.toLowerCase().indexOf(query.toLowerCase());
  if (start === -1) return text;
  const end = start + query.length;
  return (
    <>
      {text.slice(0, start)}
      <mark className="bg-transparent font-bold text-ink">{text.slice(start, end)}</mark>
      {text.slice(end)}
    </>
  );
}

function ResultSkeleton() {
  return (
    <div className="flex items-center gap-3 px-3 py-2.5" aria-hidden="true">
      <Skeleton className="size-14 shrink-0 rounded-lg" />
      <div className="min-w-0 flex-1">
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="mt-2 h-3 w-1/2" />
      </div>
    </div>
  );
}

function Message({ icon: Icon, title, children }) {
  return (
    <div className="flex flex-col items-center px-6 py-10 text-center">
      <span className="flex size-11 items-center justify-center rounded-full bg-subtle">
        <Icon aria-hidden="true" className="size-5 text-muted" strokeWidth={1.75} />
      </span>
      <p className="mt-3 text-sm font-semibold">{title}</p>
      {children}
    </div>
  );
}

// The search form and its results. Mounted only while the dialog is open, so every
// visit starts with an empty query. Implements the ARIA combobox pattern: focus stays
// in the input and the arrow keys move the active option.
function SearchPanel({ onClose }) {
  const navigate = useNavigate();
  const { city, setCity } = useCity();
  const [query, setQuery] = useState('');
  const [result, setResult] = useState({ key: null, events: null, error: null });
  const [active, setActive] = useState({ key: null, index: -1 });
  const [attempt, setAttempt] = useState(0);
  const listRef = useRef(null);
  const inputRef = useRef(null);
  const baseId = useId();

  const q = query.trim().slice(0, 100);
  const searchable = q.length >= MIN_QUERY_LENGTH;
  const requestKey = JSON.stringify([q, city, attempt]);

  useEffect(() => {
    if (!searchable) return undefined;
    let current = true;
    const timer = setTimeout(() => {
      eventService
        .searchEvents({ q, city })
        .then((events) => current && setResult({ key: requestKey, events, error: null }))
        .catch((error) => current && setResult({ key: requestKey, events: null, error }));
    }, SEARCH_DELAY_MS);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [searchable, q, city, requestKey]);

  const isLoading = searchable && result.key !== requestKey;
  // While a new search runs, the previous results stay visible (dimmed) instead of flickering.
  const shownEvents = searchable ? result.events : null;
  const error = searchable && !isLoading ? result.error : null;
  const matches = shownEvents?.slice(0, MAX_RESULTS) ?? [];
  const total = shownEvents?.length ?? 0;

  // Options: the matching events, then "see all results" in Explore.
  const options = searchable && matches.length > 0 ? [...matches.map((event) => ({ event })), { explore: true }] : [];
  const activeIndex = active.key === requestKey ? active.index : -1;
  const optionId = (index) => `${baseId}-option-${index}`;

  useEffect(() => {
    if (activeIndex < 0) return;
    listRef.current?.querySelector(`[data-index="${activeIndex}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex]);

  // Widening the search removes the button that was clicked, so keep focus in the input.
  function searchAllCities() {
    setCity('');
    inputRef.current?.focus();
  }

  function open(option) {
    navigate(option.explore ? exploreUrl(q) : `/events/${option.event.id}`);
    onClose();
  }

  function handleKeyDown(event) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      if (options.length === 0) return;
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      // -1 means "back in the input"; moving past either end wraps through it.
      const next = activeIndex + step;
      const index = next >= options.length ? -1 : next < -1 ? options.length - 1 : next;
      setActive({ key: requestKey, index });
    } else if (event.key === 'Enter') {
      event.preventDefault();
      if (activeIndex >= 0) open(options[activeIndex]);
      else if (q) open({ explore: true });
    }
  }

  let body;
  if (!searchable) {
    body = (
      <div className="px-4 py-5 sm:px-5">
        {q.length > 0 && <p className="mb-4 text-sm text-muted">Keep typing: enter at least {MIN_QUERY_LENGTH} characters.</p>}
        <p className="text-xs font-semibold tracking-wider text-muted uppercase">Browse by category</p>
        <ul className="mt-3 flex flex-wrap gap-2">
          {CATEGORIES.map(({ name }) => (
            <li key={name}>
              <Link
                to={`/events?category=${encodeURIComponent(name)}`}
                onClick={onClose}
                className="inline-flex h-9 items-center gap-2 rounded-full border border-line px-3.5 text-sm transition-colors hover:border-neutral-400"
              >
                <CategoryIcon category={name} aria-hidden="true" className="size-4 text-muted" strokeWidth={1.75} />
                {name}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    );
  } else if (error) {
    body = (
      <Message icon={CircleAlert} title="Search isn’t available right now">
        <p className="mt-1 text-sm text-muted">We couldn’t reach Gather. Check your connection and try again.</p>
        <button
          type="button"
          onClick={() => setAttempt((value) => value + 1)}
          className="mt-4 h-10 rounded-lg border border-line px-4 text-sm font-medium hover:border-neutral-400"
        >
          Try again
        </button>
      </Message>
    );
  } else if (isLoading && !shownEvents) {
    body = (
      <div className="p-2">
        <ResultSkeleton />
        <ResultSkeleton />
        <ResultSkeleton />
      </div>
    );
  } else if (total === 0) {
    body = (
      <Message icon={SearchX} title={`No upcoming events match “${q}”${city ? ` in ${city}` : ''}`}>
        <p className="mt-1 max-w-xs text-sm text-muted">
          Search looks at event names, venues, categories and cities. Check the spelling or try a shorter word.
        </p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          {city && (
            <button
              type="button"
              onClick={searchAllCities}
              className="h-10 rounded-lg border border-line px-4 text-sm font-medium hover:border-neutral-400"
            >
              Search all cities
            </button>
          )}
          <Link
            to="/events"
            onClick={onClose}
            className="inline-flex h-10 items-center rounded-lg bg-ink px-4 text-sm font-medium text-white hover:bg-neutral-800"
          >
            Browse all events
          </Link>
        </div>
      </Message>
    );
  } else {
    body = (
      <ul
        id={`${baseId}-listbox`}
        ref={listRef}
        role="listbox"
        aria-label="Matching events"
        className={`p-2 transition-opacity ${isLoading ? 'opacity-60' : ''}`}
      >
        {options.map((option, index) => {
          const selected = index === activeIndex;
          const common = {
            id: optionId(index),
            role: 'option',
            'aria-selected': selected,
            'data-index': index,
            onMouseMove: () => !selected && setActive({ key: requestKey, index }),
            onClick: () => open(option),
          };

          if (option.explore) {
            return (
              <li
                key="explore"
                {...common}
                className={`mt-1 flex cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-3 text-sm font-medium ${selected ? 'bg-subtle' : ''}`}
              >
                {total > MAX_RESULTS ? `See all ${total} results` : 'Open these results in Explore'}
                <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
              </li>
            );
          }

          const { event } = option;
          return (
            <li
              key={event.id}
              {...common}
              className={`flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 ${selected ? 'bg-subtle' : ''}`}
            >
              <EventImage
                src={event.imageUrl}
                alt=""
                category={event.category}
                width={160}
                className="size-14 shrink-0 rounded-lg"
              />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">
                  <Highlighted text={event.name} query={q} />
                </span>
                <span className="mt-0.5 block truncate text-xs text-accent">{formatDayAndTime(event.date)}</span>
                <span className="mt-0.5 block truncate text-xs text-muted">
                  {event.venue}, {event.city} · {event.category}
                </span>
              </span>
              <span className="hidden shrink-0 text-sm font-medium sm:block">{formatPrice(event.priceInPaise)}</span>
            </li>
          );
        })}
      </ul>
    );
  }

  let announcement = '';
  if (searchable && !isLoading) {
    if (error) announcement = 'Search failed.';
    else announcement = total === 0 ? 'No matching events.' : `${pluralize(total, 'matching event')}.`;
  }

  return (
    <div className="flex h-full max-h-[inherit] flex-col">
      <div className="flex items-center gap-2 border-b border-line px-3 sm:px-4">
        <Search aria-hidden="true" className="size-5 shrink-0 text-muted" />
        <label htmlFor={`${baseId}-input`} className="sr-only">
          Search events
        </label>
        <input
          id={`${baseId}-input`}
          ref={inputRef}
          data-autofocus
          type="text"
          role="combobox"
          aria-expanded={options.length > 0}
          aria-controls={options.length > 0 ? `${baseId}-listbox` : undefined}
          aria-autocomplete="list"
          aria-activedescendant={activeIndex >= 0 ? optionId(activeIndex) : undefined}
          autoComplete="off"
          enterKeyHint="search"
          maxLength={100}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Search events, venues, categories or cities"
          className="h-14 min-w-0 flex-1 bg-transparent text-base placeholder:text-neutral-400 focus:outline-none"
        />
        <button
          type="button"
          onClick={onClose}
          className="flex size-10 shrink-0 items-center justify-center rounded-full text-muted hover:bg-subtle hover:text-ink"
          aria-label="Close search"
        >
          <X aria-hidden="true" className="size-5" />
        </button>
      </div>

      <div className="flex items-center gap-1.5 border-b border-line bg-canvas px-4 py-2 text-xs text-muted sm:px-5">
        {city ? (
          <>
            <MapPin aria-hidden="true" className="size-3.5 text-accent" />
            <span>
              Searching upcoming events in <span className="font-medium text-ink">{city}</span>
            </span>
            <button type="button" onClick={searchAllCities} className="ml-auto font-medium text-ink underline-offset-2 hover:underline">
              Search all cities
            </button>
          </>
        ) : (
          <>
            <CalendarSearch aria-hidden="true" className="size-3.5" />
            <span>Searching upcoming events in all cities</span>
          </>
        )}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">{body}</div>

      <p className="hidden border-t border-line px-5 py-2.5 text-xs text-muted sm:block">
        <kbd className="font-sans font-medium text-ink">↑</kbd> <kbd className="font-sans font-medium text-ink">↓</kbd> to
        move · <kbd className="font-sans font-medium text-ink">Enter</kbd> to open ·{' '}
        <kbd className="font-sans font-medium text-ink">Esc</kbd> to close
      </p>

      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>
    </div>
  );
}

// Site-wide search, opened from the navbar (or with "/" and Ctrl/⌘+K). Results come
// from GET /api/events/search?q=&city=, so they always reflect real upcoming events.
export default function SearchDialog({ open, onClose }) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;
    if (open && !dialog.open) {
      dialog.showModal();
      dialog.querySelector('[data-autofocus]')?.focus();
    }
    if (!open && dialog.open) dialog.close();
    if (!open) return undefined;

    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = overflow;
    };
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      aria-label="Search events"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === dialogRef.current) onClose();
      }}
      className="m-0 h-dvh max-h-none w-full max-w-none bg-white p-0 text-ink sm:mx-auto sm:mt-[10vh] sm:h-fit sm:max-h-[min(40rem,80vh)] sm:w-[calc(100%-2rem)] sm:max-w-xl sm:rounded-2xl sm:border sm:border-line sm:shadow-raised"
    >
      {open && <SearchPanel onClose={onClose} />}
    </dialog>
  );
}

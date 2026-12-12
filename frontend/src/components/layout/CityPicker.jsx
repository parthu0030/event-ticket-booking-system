import { Check, ChevronDown, Globe2, MapPin } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import useCity from '../../hooks/useCity.js';

// Navbar location control: a button that opens a list of the cities that have upcoming
// events (from GET /api/events/cities) plus "All cities". The choice is stored by
// CityProvider and filters the homepage and Explore. It never asks for device location.
export default function CityPicker({ className = '' }) {
  const { city, setCity, cities, citiesStatus, refreshCities } = useCity();
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const buttonRef = useRef(null);
  const listRef = useRef(null);
  const listId = useId();

  // Keep a stored city selectable even if it has no upcoming events right now.
  const options = ['', ...(city && !cities.includes(city) ? [city, ...cities] : cities)];

  useEffect(() => {
    if (!open) return undefined;
    // Start keyboard navigation on the current choice.
    listRef.current?.querySelector('[aria-selected="true"]')?.focus();

    const closeOnOutsidePointer = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener('pointerdown', closeOnOutsidePointer);
    return () => document.removeEventListener('pointerdown', closeOnOutsidePointer);
  }, [open]);

  function close({ restoreFocus = true } = {}) {
    setOpen(false);
    if (restoreFocus) buttonRef.current?.focus();
  }

  function choose(value) {
    setCity(value);
    close();
  }

  function handleListKeyDown(event) {
    const items = [...listRef.current.querySelectorAll('[role="option"]')];
    const index = items.indexOf(document.activeElement);
    const focusAt = (next) => {
      event.preventDefault();
      items[(next + items.length) % items.length]?.focus();
    };

    if (event.key === 'ArrowDown') focusAt(index + 1);
    else if (event.key === 'ArrowUp') focusAt(index - 1);
    else if (event.key === 'Home') focusAt(0);
    else if (event.key === 'End') focusAt(items.length - 1);
    else if (event.key === 'Escape') {
      event.preventDefault();
      close();
    } else if (event.key === 'Tab') close({ restoreFocus: false });
  }

  return (
    <div ref={rootRef} className={`relative min-w-0 ${className}`}>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((current) => !current)}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown' && !open) {
            event.preventDefault();
            setOpen(true);
          }
        }}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        className="flex min-h-10 w-full min-w-0 items-center gap-2 rounded-lg py-1.5 pr-1.5 pl-1 text-left transition-colors hover:bg-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
      >
        <MapPin aria-hidden="true" className="size-5 shrink-0 text-accent" strokeWidth={2} />
        <span className="min-w-0 leading-tight">
          <span className="sr-only">Location: </span>
          <span className="block truncate text-sm font-semibold">{city || 'All cities'}</span>
          <span className="hidden truncate text-xs text-muted sm:block">{city ? 'Change location' : 'Choose your city'}</span>
        </span>
        <ChevronDown
          aria-hidden="true"
          className={`hidden size-4 shrink-0 text-muted transition-transform min-[390px]:block ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div className="absolute top-full left-0 z-50 mt-2 w-[min(17rem,calc(100vw-7rem))] origin-top-left animate-menu-in overflow-hidden rounded-xl border border-line bg-white shadow-raised">
          <p className="px-4 pt-3.5 pb-2 text-xs font-semibold tracking-wider text-muted uppercase">Choose a city</p>
          <ul
            id={listId}
            ref={listRef}
            role="listbox"
            aria-label="Cities"
            onKeyDown={handleListKeyDown}
            className="max-h-[min(20rem,60vh)] overflow-y-auto px-1.5 pb-1.5"
          >
            {options.map((value) => {
              const selected = value === city;
              const Icon = value ? MapPin : Globe2;
              return (
                <li key={value || 'all'} role="none">
                  <button
                    type="button"
                    role="option"
                    aria-selected={selected}
                    tabIndex={-1}
                    onClick={() => choose(value)}
                    className={`flex h-11 w-full items-center gap-3 rounded-lg px-2.5 text-left text-sm transition-colors hover:bg-subtle focus:bg-subtle focus:outline-none ${
                      selected ? 'font-semibold' : ''
                    }`}
                  >
                    <Icon aria-hidden="true" className="size-4 shrink-0 text-muted" strokeWidth={1.75} />
                    <span className="min-w-0 flex-1 truncate">{value || 'All cities'}</span>
                    {selected && <Check aria-hidden="true" className="size-4 shrink-0 text-accent" />}
                  </button>
                </li>
              );
            })}
          </ul>
          {citiesStatus === 'loading' && (
            <p role="status" className="border-t border-line px-4 py-3 text-xs text-muted">
              Loading cities…
            </p>
          )}
          {citiesStatus === 'error' && (
            <p className="flex items-center justify-between gap-3 border-t border-line px-4 py-3 text-xs text-muted">
              Cities couldn’t be loaded.
              <button type="button" onClick={refreshCities} className="font-medium text-ink hover:underline">
                Try again
              </button>
            </p>
          )}
          {citiesStatus === 'ready' && cities.length === 0 && (
            <p className="border-t border-line px-4 py-3 text-xs text-muted">No city has upcoming events yet.</p>
          )}
        </div>
      )}
    </div>
  );
}

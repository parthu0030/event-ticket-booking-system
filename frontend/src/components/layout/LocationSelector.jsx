import { ChevronDown, MapPin } from 'lucide-react';
import { useId } from 'react';
import useCity from '../../hooks/useCity.js';

// `variant="header"` shows the city on two lines in the navbar; the native <select>
// sits on top (transparent) so keyboard and screen-reader behaviour stay native.
export default function LocationSelector({ variant = 'field', className = '' }) {
  const { city, setCity, cities } = useCity();
  const id = useId();
  // Keep a stored city selectable even if it has no upcoming events right now.
  const options = city && !cities.includes(city) ? [city, ...cities] : cities;

  const select = (selectClassName) => (
    <select id={id} value={city} onChange={(event) => setCity(event.target.value)} className={selectClassName}>
      <option value="">All cities</option>
      {options.map((name) => (
        <option key={name} value={name}>
          {name}
        </option>
      ))}
    </select>
  );

  if (variant === 'header') {
    return (
      <div
        className={`relative flex min-w-0 items-center gap-2 rounded-lg py-1.5 pr-1.5 pl-1 transition-colors focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ink hover:bg-subtle ${className}`}
      >
        <MapPin aria-hidden="true" className="size-5 shrink-0 text-accent" strokeWidth={2} />
        <span className="min-w-0 leading-tight">
          <span className="block truncate text-sm font-semibold">{city || 'All cities'}</span>
          <span className="hidden truncate text-xs text-muted sm:block">
            {city ? 'Change location' : 'Choose your city'}
          </span>
        </span>
        <ChevronDown aria-hidden="true" className="size-4 shrink-0 text-muted" />
        <label htmlFor={id} className="sr-only">
          Location
        </label>
        {select('absolute inset-0 size-full cursor-pointer appearance-none opacity-0')}
      </div>
    );
  }

  return (
    <div className={`relative w-full ${className}`}>
      <label htmlFor={id} className="sr-only">
        Location
      </label>
      <MapPin aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted" />
      {select(
        'h-11 w-full appearance-none rounded-lg border border-line bg-white pr-10 pl-10 text-sm font-medium transition-colors hover:border-neutral-400 focus:border-ink focus:ring-2 focus:ring-ink/10 focus:outline-none',
      )}
      <ChevronDown aria-hidden="true" className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-muted" />
    </div>
  );
}

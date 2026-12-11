import { ChevronDown, MapPin } from 'lucide-react';
import { useId } from 'react';
import useCity from '../../hooks/useCity.js';

// City field for forms (the Explore filters). The navbar uses CityPicker instead.
// Pass `value` and `onChange` to edit a draft; without them it changes the selected city.
export default function LocationSelector({ value, onChange, className = '' }) {
  const { city, setCity, cities } = useCity();
  const id = useId();
  const selected = value ?? city;
  const change = onChange ?? setCity;
  // Keep a stored city selectable even if it has no upcoming events right now.
  const options = selected && !cities.includes(selected) ? [selected, ...cities] : cities;

  return (
    <div className={`relative w-full ${className}`}>
      <label htmlFor={id} className="sr-only">
        Location
      </label>
      <MapPin aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted" />
      <select
        id={id}
        value={selected}
        onChange={(event) => change(event.target.value)}
        className="h-11 w-full appearance-none rounded-lg border border-line bg-white pr-10 pl-10 text-sm font-medium transition-colors hover:border-neutral-400 focus:border-ink focus:ring-2 focus:ring-ink/10 focus:outline-none"
      >
        <option value="">All cities</option>
        {options.map((name) => (
          <option key={name} value={name}>
            {name}
          </option>
        ))}
      </select>
      <ChevronDown aria-hidden="true" className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-muted" />
    </div>
  );
}

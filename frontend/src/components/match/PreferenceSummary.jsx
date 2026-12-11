import { MapPin, Wallet } from 'lucide-react';
import { getCategoryIcon } from '../../utils/categories.js';
import { describeBudget } from '../../utils/gatherMatch.js';

const chip = 'inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1 text-sm';

// A read-only line of the saved Gather Match preferences.
export default function PreferenceSummary({ preferences, className = '' }) {
  const { interests, preferredCity, onlyWithinBudget } = preferences;

  return (
    <ul aria-label="Your preferences" className={`flex flex-wrap gap-2 ${className}`}>
      {interests.length === 0 && <li className={`${chip} text-muted`}>No interests chosen</li>}
      {interests.map((name) => {
        const Icon = getCategoryIcon(name);
        return (
          <li key={name} className={chip}>
            <Icon aria-hidden="true" className="size-3.5 text-muted" strokeWidth={1.75} />
            {name}
          </li>
        );
      })}
      <li className={chip}>
        <MapPin aria-hidden="true" className="size-3.5 text-muted" strokeWidth={1.75} />
        {preferredCity ?? 'Any city'}
      </li>
      <li className={chip}>
        <Wallet aria-hidden="true" className="size-3.5 text-muted" strokeWidth={1.75} />
        {describeBudget(preferences)}
        {onlyWithinBudget && <span className="text-muted">· strict</span>}
      </li>
    </ul>
  );
}

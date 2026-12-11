// State for the Explore page. The URL holds the filters, so results can be shared and the
// back button works. The API (GET /api/events/search) has no sorting or paging parameters,
// so sorting and "Load more" happen here, on the matching events it returns.
import { CATEGORY_NAMES } from './categories.js';
import { DATE_PRESETS, rangeForCustomDates, rangeForPreset } from './dateRanges.js';
import { formatAmount, formatDay } from './format.js';

export const PAGE_SIZE = 12;
export const MAX_QUERY_LENGTH = 100; // Same limit as the API.
export const FILTER_KEYS = ['category', 'date', 'from', 'to', 'minPrice', 'maxPrice'];

export const SORT_OPTIONS = [
  { value: 'recommended', label: 'Recommended' },
  { value: 'date', label: 'Date: earliest first' },
  { value: 'price-asc', label: 'Price: low to high' },
  { value: 'price-desc', label: 'Price: high to low' },
];
export const DEFAULT_SORT = 'recommended';
// "Recommended" has one documented basis: events an admin marked as featured come first.
export const RECOMMENDED_RULE = 'Featured events first, then the soonest';

const DATE_INPUT = /^\d{4}-\d{2}-\d{2}$/;
const WHOLE_RUPEES = /^\d{1,7}$/;
const PRESET_VALUES = DATE_PRESETS.map((preset) => preset.value).filter(Boolean);

const isDateInput = (value) => DATE_INPUT.test(value) && !Number.isNaN(new Date(`${value}T00:00:00`).getTime());
const toRupees = (value) => (WHOLE_RUPEES.test(value) ? String(Number(value)) : '');

// Reads the page state from the URL, dropping anything the API would reject.
export function readExploreState(searchParams) {
  const get = (key) => searchParams.get(key)?.trim() ?? '';

  const from = isDateInput(get('from')) ? get('from') : '';
  let to = isDateInput(get('to')) ? get('to') : '';
  if (from && to && to < from) to = '';

  const minPrice = toRupees(get('minPrice'));
  let maxPrice = toRupees(get('maxPrice'));
  if (minPrice && maxPrice && Number(maxPrice) < Number(minPrice)) maxPrice = '';

  const date = get('date');
  const sort = get('sort');
  const page = Number(get('page'));

  return {
    q: get('q').slice(0, MAX_QUERY_LENGTH),
    category: CATEGORY_NAMES.includes(get('category')) ? get('category') : '',
    // Custom dates win over a preset.
    date: !from && !to && PRESET_VALUES.includes(date) ? date : '',
    from,
    to,
    minPrice,
    maxPrice,
    sort: SORT_OPTIONS.some((option) => option.value === sort) ? sort : DEFAULT_SORT,
    page: Number.isInteger(page) && page >= 1 ? page : 1,
  };
}

// Builds the query for GET /api/events/search. Only parameters the API supports are sent;
// eventService drops the undefined ones.
export function toSearchParams(filters, city, now = new Date()) {
  const range = filters.from || filters.to ? rangeForCustomDates(filters.from, filters.to) : rangeForPreset(filters.date, now);
  const paise = (rupees) => (rupees === '' ? undefined : Number(rupees) * 100);

  return {
    q: filters.q || undefined,
    category: filters.category || undefined,
    city: city || undefined,
    from: range?.from?.toISOString(),
    to: range?.to?.toISOString(),
    minPriceInPaise: paise(filters.minPrice),
    maxPriceInPaise: paise(filters.maxPrice),
  };
}

const byDate = (a, b) => new Date(a.date) - new Date(b.date);
const COMPARATORS = {
  recommended: (a, b) => Number(b.isFeatured) - Number(a.isFeatured) || byDate(a, b),
  date: byDate,
  'price-asc': (a, b) => a.priceInPaise - b.priceInPaise || byDate(a, b),
  'price-desc': (a, b) => b.priceInPaise - a.priceInPaise || byDate(a, b),
};

export function sortEvents(events, sort) {
  return [...events].sort(COMPARATORS[sort] ?? COMPARATORS[DEFAULT_SORT]);
}

const dayMonth = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short' });
const shortDay = (value) => dayMonth.format(new Date(`${value}T00:00:00`));

export function dateFilterLabel({ date, from, to }) {
  if (from && from === to) return formatDay(`${from}T00:00:00`);
  if (from && to) return `${shortDay(from)} – ${shortDay(to)}`;
  if (from) return `From ${shortDay(from)}`;
  if (to) return `Until ${shortDay(to)}`;
  return DATE_PRESETS.find((preset) => preset.value === date && date)?.label ?? '';
}

export function priceFilterLabel({ minPrice, maxPrice }) {
  const rupees = (value) => formatAmount(Number(value) * 100);
  if (minPrice === '0' && maxPrice === '0') return 'Free';
  if (minPrice && maxPrice) return `${rupees(minPrice)} – ${rupees(maxPrice)}`;
  if (minPrice) return `${rupees(minPrice)} and above`;
  if (maxPrice) return `Up to ${rupees(maxPrice)}`;
  return '';
}

// The filter panel edits the date as one choice: a preset, a single day or a range.
export function dateDraftFromFilters({ date, from, to }) {
  if (from && from === to) return { mode: 'day', day: from, from: '', to: '' };
  if (from || to) return { mode: 'range', day: '', from, to };
  return { mode: date, day: '', from: '', to: '' };
}

export function dateDraftToFilters({ mode, day, from, to }) {
  if (mode === 'day') return { date: '', from: day, to: day };
  if (mode === 'range') return { date: '', from, to };
  return { date: mode, from: '', to: '' };
}

// Returns { date?, price? } messages; an empty object means the draft can be applied.
export function validateDraft({ date, minPrice, maxPrice }) {
  const errors = {};
  if ((minPrice && !WHOLE_RUPEES.test(minPrice)) || (maxPrice && !WHOLE_RUPEES.test(maxPrice))) {
    errors.price = 'Enter prices in whole rupees, for example 500.';
  } else if (minPrice && maxPrice && Number(minPrice) > Number(maxPrice)) {
    errors.price = 'The minimum price is higher than the maximum.';
  }
  if (date.mode === 'range' && date.from && date.to && date.to < date.from) {
    errors.date = 'The end date is before the start date.';
  }
  return errors;
}

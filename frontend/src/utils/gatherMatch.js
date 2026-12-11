// Gather Match on the client: the preferences form model and how the API's recommendations
// become the sections of the For You page. All scoring happens in the API
// (backend/src/utils/gatherMatch.js); this file never computes or adjusts a score.
import { CATEGORY_NAMES } from './categories.js';
import { formatAmount } from './format.js';

// Interests are the event categories, so every interest can match a real event.
export const INTEREST_OPTIONS = CATEGORY_NAMES;

// Mirrors MAX_PRICE_IN_PAISE in backend/src/validators/event.validator.js (₹1,00,000).
const MAX_BUDGET_RUPEES = 100_000;
const WHOLE_RUPEES = /^\d+$/;

export const EMPTY_FORM = Object.freeze({
  interests: [],
  preferredCity: '',
  minBudget: '',
  maxBudget: '',
  onlyWithinBudget: false,
});

export function toggleInterest(interests, name) {
  return interests.includes(name) ? interests.filter((interest) => interest !== name) : [...interests, name];
}

const rupeesText = (paise) => (paise == null ? '' : String(paise / 100));
const toPaise = (rupees) => (rupees.trim() === '' ? null : Number(rupees.trim()) * 100);

export function preferencesToForm(preferences) {
  if (!preferences) return { ...EMPTY_FORM };
  return {
    interests: [...preferences.interests],
    preferredCity: preferences.preferredCity ?? '',
    minBudget: rupeesText(preferences.minBudgetInPaise),
    maxBudget: rupeesText(preferences.maxBudgetInPaise),
    onlyWithinBudget: preferences.onlyWithinBudget,
  };
}

function budgetError(value) {
  const text = value.trim();
  if (text === '') return undefined;
  if (!WHOLE_RUPEES.test(text)) return 'Enter a whole number of rupees, 0 or more';
  if (Number(text) > MAX_BUDGET_RUPEES) return 'Budget cannot exceed ₹1,00,000';
  return undefined;
}

// The same rules as the API, checked before saving so mistakes show next to the field.
export function validatePreferencesForm(form) {
  const errors = {};
  const city = form.preferredCity.trim();
  if (city.length === 1) errors.preferredCity = 'Enter at least 2 characters';

  const minError = budgetError(form.minBudget);
  const maxError = budgetError(form.maxBudget);
  if (minError) errors.minBudget = minError;
  if (maxError) errors.maxBudget = maxError;

  const min = form.minBudget.trim();
  const max = form.maxBudget.trim();
  if (!minError && !maxError && min !== '' && max !== '' && Number(min) > Number(max)) {
    errors.maxBudget = 'Maximum must be at least the minimum';
  }
  if (form.onlyWithinBudget && min === '' && max === '') {
    errors.onlyWithinBudget = 'Set a minimum or maximum budget first';
  }
  return errors;
}

// The body for PUT /api/users/me/preferences. Call only with a form that validated.
export function formToPayload(form) {
  return {
    interests: [...form.interests],
    preferredCity: form.preferredCity.trim() || null,
    minBudgetInPaise: toPaise(form.minBudget),
    maxBudgetInPaise: toPaise(form.maxBudget),
    onlyWithinBudget: form.onlyWithinBudget,
  };
}

const hasBudget = (preferences) => preferences.minBudgetInPaise != null || preferences.maxBudgetInPaise != null;

export function hasPreferences(preferences) {
  if (!preferences) return false;
  return preferences.interests.length > 0 || Boolean(preferences.preferredCity) || hasBudget(preferences);
}

export function describeBudget(preferences) {
  const { minBudgetInPaise: min, maxBudgetInPaise: max } = preferences;
  if (min == null && max == null) return 'Any budget';
  if (max === 0) return 'Free events only';
  if (min == null) return `Up to ${formatAmount(max)}`;
  if (max == null) return `From ${formatAmount(min)}`;
  return `${formatAmount(min)} – ${formatAmount(max)}`;
}

// Cities to choose from: those with upcoming events, plus a saved city that has none right now
// (so it stays visible and can be kept), alphabetically.
export function cityOptions(cities, preferredCity) {
  const known = cities.some((city) => city.toLowerCase() === preferredCity?.toLowerCase());
  const options = preferredCity && !known ? [...cities, preferredCity] : [...cities];
  return options.sort((a, b) => a.localeCompare(b));
}

export const formatMatchScore = (score, maxScore) => `${score}/${maxScore}`;
export const matchScoreLabel = (score, maxScore) => `Match score ${score} out of ${maxScore}`;

// Turns the API's ranked recommendations and section ids into the page's sections. A section
// appears only for a preference the user has set. When nothing matches that preference it
// says so (status 'empty'); when its matches all appear in an earlier section it is left out
// rather than repeating them.
export function buildMatchSections(data) {
  const { personalized, preferences, recommendations, sections } = data;
  if (!personalized) return [];

  const byId = new Map(recommendations.map((item) => [item.event.id, item]));
  const { interests, preferredCity } = preferences;

  const candidates = [
    {
      key: 'bestMatches',
      title: 'Best Matches',
      description: 'Your highest scores right now',
      applies: true,
      emptyMessage: 'No upcoming events match your preferences yet. Try more interests or a wider budget.',
    },
    {
      key: 'interests',
      title: 'Based on Your Interests',
      description: interests.join(', '),
      applies: interests.length > 0,
      emptyMessage: `No upcoming ${interests.join(', ')} events right now.`,
    },
    {
      key: 'budget',
      title: 'Within Your Budget',
      description: describeBudget(preferences),
      applies: hasBudget(preferences),
      emptyMessage: 'No upcoming events fit this budget right now.',
    },
    {
      key: 'city',
      title: 'Happening in Your City',
      description: `Events in ${preferredCity}`,
      applies: Boolean(preferredCity),
      emptyMessage: `No upcoming events in ${preferredCity} right now.`,
    },
  ];

  return candidates.flatMap(({ applies, ...section }) => {
    if (!applies) return [];
    const { eventIds, total } = sections[section.key];
    const items = eventIds.map((id) => byId.get(id)).filter(Boolean);
    if (items.length > 0) return [{ ...section, status: 'items', items }];
    if (total === 0) return [{ ...section, status: 'empty', items: [] }];
    return [];
  });
}

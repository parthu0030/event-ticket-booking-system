import { DEFAULT_SCORING } from '../config/gatherMatch.js';

// The Gather Match engine. Pure functions of (events, preferences, now, config): no
// database, no randomness and no clock of its own, so the same input always gives the
// same ranking. Every point comes from a stored event field (category, city,
// priceInPaise, date, availableSeats) compared with the user's saved preferences.

const DAY_MS = 24 * 60 * 60 * 1000;
const WEIGHT_KEYS = ['interest', 'city', 'budget', 'upcoming', 'availability'];

const EMPTY_PREFERENCES = Object.freeze({
  interests: [],
  preferredCity: null,
  minBudgetInPaise: null,
  maxBudgetInPaise: null,
  onlyWithinBudget: false,
});

const SECTION_KEYS = ['bestMatches', 'interests', 'budget', 'city'];

const isPositiveInteger = (value) => Number.isInteger(value) && value >= 1;

// Throws if the config could produce scores that are not "out of 100", rank later events
// above sooner ones, or build sections the For You page cannot show. Returns it otherwise.
export function validateScoringConfig(config) {
  const { weights, upcomingTiers, sectionSizes, limit } = config;

  for (const key of WEIGHT_KEYS) {
    const weight = weights?.[key];
    if (!Number.isInteger(weight) || weight < 0) {
      throw new Error(`Gather Match weight "${key}" must be a whole number of points, 0 or more`);
    }
  }

  const total = WEIGHT_KEYS.reduce((sum, key) => sum + weights[key], 0);
  if (total !== 100) {
    throw new Error(`Gather Match weights must add up to 100 (they add up to ${total})`);
  }

  if (!Array.isArray(upcomingTiers) || upcomingTiers.length === 0) {
    throw new Error('Gather Match needs at least one upcoming tier');
  }

  let previousDays = 0;
  let previousShare = 1;
  for (const tier of upcomingTiers) {
    if (!(tier.withinDays > previousDays)) {
      throw new Error('Gather Match upcoming tiers must be in increasing order of withinDays');
    }
    if (!(tier.share >= 0 && tier.share <= 1)) {
      throw new Error('Gather Match upcoming tier shares must be between 0 and 1');
    }
    if (tier.share > previousShare) {
      throw new Error('Gather Match upcoming tier shares must not grow: sooner events never earn less than later ones');
    }
    previousDays = tier.withinDays;
    previousShare = tier.share;
  }

  for (const key of SECTION_KEYS) {
    if (!isPositiveInteger(sectionSizes?.[key])) {
      throw new Error(`Gather Match section size "${key}" must be a whole number of 1 or more`);
    }
  }

  if (!isPositiveInteger(limit)) {
    throw new Error('Gather Match limit must be a whole number of 1 or more');
  }

  return config;
}

function normalizePreferences(preferences) {
  if (!preferences) return EMPTY_PREFERENCES;
  return {
    ...EMPTY_PREFERENCES,
    ...preferences,
    interests: Array.isArray(preferences.interests) ? preferences.interests : [],
  };
}

const normalizeCity = (city) => (typeof city === 'string' ? city.trim().toLowerCase() : '');
const hasBudget = (preferences) => preferences.minBudgetInPaise != null || preferences.maxBudgetInPaise != null;
const toTime = (date) => new Date(date).getTime();

// True once the user has set anything that can be matched: an interest, a city or a budget bound.
export function hasPreferences(preferences) {
  if (!preferences) return false;
  const normalized = normalizePreferences(preferences);
  return normalized.interests.length > 0 || normalizeCity(normalized.preferredCity) !== '' || hasBudget(normalized);
}

function isWithinBudget(priceInPaise, preferences) {
  if (!hasBudget(preferences)) return false;
  const { minBudgetInPaise: min, maxBudgetInPaise: max } = preferences;
  return (min == null || priceInPaise >= min) && (max == null || priceInPaise <= max);
}

// The index of the first upcoming tier the event falls inside, or -1 (started, or too far away).
function upcomingTierIndex(event, now, tiers) {
  const daysAway = (toTime(event.date) - now.getTime()) / DAY_MS;
  if (daysAway <= 0) return -1;
  return tiers.findIndex((tier) => daysAway <= tier.withinDays);
}

// Scores one event out of 100 and says why, in the order the components weigh.
export function scoreEvent(event, preferences, { now = new Date(), config = DEFAULT_SCORING } = {}) {
  const prefs = normalizePreferences(preferences);
  const { weights, upcomingTiers } = config;
  const city = normalizeCity(prefs.preferredCity);

  const matches = {
    interest: prefs.interests.includes(event.category),
    city: city !== '' && normalizeCity(event.city) === city,
    budget: isWithinBudget(event.priceInPaise, prefs),
  };
  const tierIndex = upcomingTierIndex(event, now, upcomingTiers);

  const breakdown = {
    interest: matches.interest ? weights.interest : 0,
    city: matches.city ? weights.city : 0,
    budget: matches.budget ? weights.budget : 0,
    upcoming: tierIndex === -1 ? 0 : Math.round(weights.upcoming * upcomingTiers[tierIndex].share),
    availability: event.availableSeats > 0 ? weights.availability : 0,
  };
  const score = WEIGHT_KEYS.reduce((sum, key) => sum + breakdown[key], 0);

  const reasons = [];
  if (matches.interest) reasons.push(`Matches your interest in ${event.category}.`);
  if (matches.city) reasons.push('Happening in your preferred city.');
  if (matches.budget) reasons.push('Fits your budget.');
  if (tierIndex === 0) reasons.push(`Happening in the next ${upcomingTiers[0].withinDays} days.`);

  return { score, breakdown, matches, reasons };
}

// Plain code-unit comparison: the same order on every machine, whatever its locale.
const compareText = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

// Highest score first; ties go to the sooner event, then by name and id, so the order is total.
function byRank(a, b) {
  return (
    b.score - a.score ||
    toTime(a.event.date) - toTime(b.event.date) ||
    compareText(a.event.name, b.event.name) ||
    compareText(a.event.id, b.event.id)
  );
}

const emptySection = () => ({ eventIds: [], total: 0 });

// Splits ranked recommendations into the For You sections. Each event appears in the first
// section it qualifies for only. `total` counts every recommendation that matches the
// section's preference, so the page can tell "none in your city" from "all shown above".
function buildSections(recommendations, personalized, sizes) {
  const sections = Object.fromEntries(SECTION_KEYS.map((key) => [key, emptySection()]));
  if (!personalized) return sections;

  const shown = new Set();
  const fill = (key, qualifies) => {
    const matching = recommendations.filter(qualifies);
    const eventIds = matching
      .map((item) => item.event.id)
      .filter((id) => !shown.has(id))
      .slice(0, sizes[key]);
    eventIds.forEach((id) => shown.add(id));
    sections[key] = { eventIds, total: matching.length };
  };

  fill('bestMatches', () => true);
  fill('interests', (item) => item.matches.interest);
  fill('budget', (item) => item.matches.budget);
  fill('city', (item) => item.matches.city);
  return sections;
}

// Ranks the events for one user. Past, started and sold-out events are never recommended.
// With a profile, only events that match at least one preference are kept (and, if the
// user asked, only those inside the budget). Without one, every bookable upcoming event
// is returned, soonest first, and `personalized` is false.
export function recommendEvents(events, preferences, { now = new Date(), config = DEFAULT_SCORING } = {}) {
  const prefs = normalizePreferences(preferences);
  const personalized = hasPreferences(prefs);
  const budgetOnly = prefs.onlyWithinBudget && hasBudget(prefs);
  const seen = new Set();
  const ranked = [];

  for (const event of events) {
    if (seen.has(event.id)) continue;
    seen.add(event.id);
    if (toTime(event.date) <= now.getTime() || !(event.availableSeats > 0)) continue;

    const result = scoreEvent(event, prefs, { now, config });
    const { matches } = result;
    if (personalized && !matches.interest && !matches.city && !matches.budget) continue;
    if (budgetOnly && !matches.budget) continue;

    ranked.push({ event, ...result });
  }

  ranked.sort(byRank);
  const recommendations = ranked.slice(0, config.limit);

  return { personalized, recommendations, sections: buildSections(recommendations, personalized, config.sectionSizes) };
}

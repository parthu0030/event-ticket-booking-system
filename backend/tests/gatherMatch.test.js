import { describe, expect, it } from 'vitest';
import { DEFAULT_SCORING } from '../src/config/gatherMatch.js';
import {
  hasPreferences,
  recommendEvents,
  scoreEvent,
  validateScoringConfig,
} from '../src/utils/gatherMatch.js';

// Unit tests for the Gather Match engine. It is a pure function of (events, preferences,
// now, config), so every case here fixes the clock and builds plain event objects.
const NOW = new Date('2026-12-11T12:00:00.000Z');
const DAY = 24 * 60 * 60 * 1000;
const daysAfterNow = (days) => new Date(NOW.getTime() + days * DAY);

let sequence = 0;
function event(overrides = {}) {
  sequence += 1;
  return {
    id: `evt-${String(sequence).padStart(3, '0')}`,
    name: `Event ${sequence}`,
    category: 'Music',
    city: 'Mumbai',
    date: daysAfterNow(20),
    priceInPaise: 50_000,
    totalSeats: 100,
    availableSeats: 100,
    ...overrides,
  };
}

const NO_PREFERENCES = {
  interests: [],
  preferredCity: null,
  minBudgetInPaise: null,
  maxBudgetInPaise: null,
  onlyWithinBudget: false,
};
const prefs = (overrides = {}) => ({ ...NO_PREFERENCES, ...overrides });
const score = (evt, preferences) => scoreEvent(evt, preferences, { now: NOW });
const recommend = (events, preferences, options = {}) => recommendEvents(events, preferences, { now: NOW, ...options });
const ids = (items) => items.map((item) => item.event.id);

describe('scoring configuration', () => {
  it('uses the documented default weights, which add up to 100', () => {
    expect(DEFAULT_SCORING.weights).toEqual({ interest: 40, city: 25, budget: 20, upcoming: 10, availability: 5 });
    expect(() => validateScoringConfig(DEFAULT_SCORING)).not.toThrow();
  });

  it('rejects weights that do not add up to 100', () => {
    const config = { ...DEFAULT_SCORING, weights: { ...DEFAULT_SCORING.weights, interest: 50 } };
    expect(() => validateScoringConfig(config)).toThrow(/add up to 100/);
  });

  it('rejects negative or fractional weights', () => {
    const negative = { ...DEFAULT_SCORING, weights: { interest: 45, city: 25, budget: 20, upcoming: 15, availability: -5 } };
    const fractional = { ...DEFAULT_SCORING, weights: { interest: 39.5, city: 25.5, budget: 20, upcoming: 10, availability: 5 } };
    expect(() => validateScoringConfig(negative)).toThrow(/whole number/);
    expect(() => validateScoringConfig(fractional)).toThrow(/whole number/);
  });

  it('rejects upcoming tiers that are not in increasing order of days', () => {
    const config = {
      ...DEFAULT_SCORING,
      upcomingTiers: [
        { withinDays: 30, share: 0.3 },
        { withinDays: 7, share: 1 },
      ],
    };
    expect(() => validateScoringConfig(config)).toThrow(/increasing/);
  });

  it('rejects an upcoming tier share outside 0 to 1', () => {
    const config = { ...DEFAULT_SCORING, upcomingTiers: [{ withinDays: 7, share: 1.5 }] };
    expect(() => validateScoringConfig(config)).toThrow(/between 0 and 1/);
  });

  it('rejects a missing or empty list of upcoming tiers', () => {
    expect(() => validateScoringConfig({ ...DEFAULT_SCORING, upcomingTiers: undefined })).toThrow(/at least one upcoming tier/);
    expect(() => validateScoringConfig({ ...DEFAULT_SCORING, upcomingTiers: [] })).toThrow(/at least one upcoming tier/);
  });

  it('rejects upcoming tiers that give later events a bigger share than sooner ones', () => {
    const config = {
      ...DEFAULT_SCORING,
      upcomingTiers: [
        { withinDays: 7, share: 0.5 },
        { withinDays: 14, share: 0.8 },
      ],
    };
    expect(() => validateScoringConfig(config)).toThrow(/sooner events/);
  });

  it('rejects a limit that is not a whole number of 1 or more', () => {
    for (const limit of [0, -5, 2.5, '50', undefined]) {
      expect(() => validateScoringConfig({ ...DEFAULT_SCORING, limit })).toThrow(/limit must be a whole number of 1 or more/);
    }
  });

  it('rejects section sizes that are missing or not whole numbers of 1 or more', () => {
    const sizes = DEFAULT_SCORING.sectionSizes;
    const withSizes = (sectionSizes) => ({ ...DEFAULT_SCORING, sectionSizes });

    expect(() => validateScoringConfig(withSizes(undefined))).toThrow(/section size "bestMatches"/);
    expect(() => validateScoringConfig(withSizes({ ...sizes, city: undefined }))).toThrow(/section size "city"/);
    expect(() => validateScoringConfig(withSizes({ ...sizes, budget: 0 }))).toThrow(/section size "budget"/);
    expect(() => validateScoringConfig(withSizes({ ...sizes, interests: 2.5 }))).toThrow(/section size "interests"/);
  });

  it('applies custom weights when a config is passed in', () => {
    const config = { ...DEFAULT_SCORING, weights: { interest: 70, city: 10, budget: 10, upcoming: 5, availability: 5 } };
    const result = scoreEvent(event({ category: 'Comedy' }), prefs({ interests: ['Comedy'] }), { now: NOW, config });
    expect(result.breakdown.interest).toBe(70);
  });
});

describe('hasPreferences', () => {
  it('is false for an empty or missing profile', () => {
    expect(hasPreferences(NO_PREFERENCES)).toBe(false);
    expect(hasPreferences(null)).toBe(false);
  });

  it('is true once any interest, city or budget bound is set', () => {
    expect(hasPreferences(prefs({ interests: ['Music'] }))).toBe(true);
    expect(hasPreferences(prefs({ preferredCity: 'Pune' }))).toBe(true);
    expect(hasPreferences(prefs({ minBudgetInPaise: 0 }))).toBe(true);
    expect(hasPreferences(prefs({ maxBudgetInPaise: 100_000 }))).toBe(true);
  });
});

describe('scoreEvent', () => {
  it('adds the interest weight when the category is one of the user’s interests', () => {
    const matching = score(event({ category: 'Technology' }), prefs({ interests: ['Technology', 'Music'] }));
    const other = score(event({ category: 'Sports' }), prefs({ interests: ['Technology', 'Music'] }));

    expect(matching.breakdown.interest).toBe(40);
    expect(other.breakdown.interest).toBe(0);
    expect(matching.score - other.score).toBe(40);
    expect(matching.reasons).toContain('Matches your interest in Technology.');
  });

  it('adds the city weight for the preferred city, ignoring case and spaces', () => {
    const matching = score(event({ city: 'Mumbai' }), prefs({ preferredCity: '  mumbai ' }));
    const other = score(event({ city: 'Pune' }), prefs({ preferredCity: 'Mumbai' }));

    expect(matching.breakdown.city).toBe(25);
    expect(other.breakdown.city).toBe(0);
    expect(matching.reasons).toContain('Happening in your preferred city.');
  });

  it('adds the budget weight only for prices inside the budget, bounds included', () => {
    const budget = prefs({ minBudgetInPaise: 50_000, maxBudgetInPaise: 150_000 });

    expect(score(event({ priceInPaise: 50_000 }), budget).breakdown.budget).toBe(20);
    expect(score(event({ priceInPaise: 150_000 }), budget).breakdown.budget).toBe(20);
    expect(score(event({ priceInPaise: 49_900 }), budget).breakdown.budget).toBe(0);
    expect(score(event({ priceInPaise: 150_100 }), budget).breakdown.budget).toBe(0);
    expect(score(event({ priceInPaise: 99_900 }), budget).reasons).toContain('Fits your budget.');
  });

  it('treats a budget with only a maximum or only a minimum as open on the other side', () => {
    expect(score(event({ priceInPaise: 0 }), prefs({ maxBudgetInPaise: 50_000 })).breakdown.budget).toBe(20);
    expect(score(event({ priceInPaise: 900_000 }), prefs({ minBudgetInPaise: 100_000 })).breakdown.budget).toBe(20);
  });

  it('gives no budget points and no budget reason when no budget is set', () => {
    const result = score(event(), prefs({ interests: ['Music'] }));
    expect(result.breakdown.budget).toBe(0);
    expect(result.matches.budget).toBe(false);
    expect(result.reasons).not.toContain('Fits your budget.');
  });

  it('scores sooner events higher with the configured upcoming tiers', () => {
    const points = (days) => score(event({ date: daysAfterNow(days) }), NO_PREFERENCES).breakdown.upcoming;

    expect(points(2)).toBe(10);
    expect(points(7)).toBe(10);
    expect(points(10)).toBe(6);
    expect(points(25)).toBe(3);
    expect(points(45)).toBe(0);
    expect(score(event({ date: daysAfterNow(3) }), NO_PREFERENCES).reasons).toContain('Happening in the next 7 days.');
  });

  it('gives availability points only while seats are left', () => {
    expect(score(event({ availableSeats: 1 }), NO_PREFERENCES).breakdown.availability).toBe(5);
    expect(score(event({ availableSeats: 0 }), NO_PREFERENCES).breakdown.availability).toBe(0);
  });

  it('reaches exactly 100 when every component matches', () => {
    const result = score(
      event({ category: 'Music', city: 'Mumbai', priceInPaise: 50_000, date: daysAfterNow(3) }),
      prefs({ interests: ['Music'], preferredCity: 'Mumbai', maxBudgetInPaise: 100_000 }),
    );

    expect(result.score).toBe(100);
    expect(result.breakdown).toEqual({ interest: 40, city: 25, budget: 20, upcoming: 10, availability: 5 });
    expect(result.reasons).toEqual([
      'Matches your interest in Music.',
      'Happening in your preferred city.',
      'Fits your budget.',
      'Happening in the next 7 days.',
    ]);
  });

  it('accepts dates as ISO strings as well as Date objects', () => {
    const asString = score(event({ date: daysAfterNow(3).toISOString() }), NO_PREFERENCES);
    expect(asString.breakdown.upcoming).toBe(10);
  });
});

describe('recommendEvents', () => {
  it('never recommends past events or an event starting right now', () => {
    const past = event({ name: 'Finished', date: daysAfterNow(-1) });
    const startingNow = event({ name: 'Starting', date: NOW });
    const upcoming = event({ name: 'Upcoming', date: daysAfterNow(5) });

    const result = recommend([past, startingNow, upcoming], prefs({ interests: ['Music'] }));

    expect(ids(result.recommendations)).toEqual([upcoming.id]);
  });

  it('never recommends sold-out events', () => {
    const soldOut = event({ availableSeats: 0 });
    const open = event({ availableSeats: 3 });

    const result = recommend([soldOut, open], prefs({ interests: ['Music'] }));

    expect(ids(result.recommendations)).toEqual([open.id]);
  });

  it('ranks by score, highest first', () => {
    const interestOnly = event({ category: 'Music', city: 'Pune', priceInPaise: 900_000 });
    const everything = event({ category: 'Music', city: 'Mumbai', priceInPaise: 10_000 });
    const cityOnly = event({ category: 'Sports', city: 'Mumbai', priceInPaise: 900_000 });

    const result = recommend(
      [cityOnly, interestOnly, everything],
      prefs({ interests: ['Music'], preferredCity: 'Mumbai', maxBudgetInPaise: 50_000 }),
    );

    expect(ids(result.recommendations)).toEqual([everything.id, interestOnly.id, cityOnly.id]);
    const scores = result.recommendations.map((item) => item.score);
    expect(scores).toEqual([...scores].sort((a, b) => b - a));
  });

  it('breaks score ties by date, then by name, so the order is always the same', () => {
    const later = event({ name: 'A later', date: daysAfterNow(20) });
    const soonerB = event({ name: 'B sooner', date: daysAfterNow(18) });
    const soonerA = event({ name: 'A sooner', date: daysAfterNow(18) });
    const preferences = prefs({ interests: ['Music'] });

    const first = recommend([later, soonerB, soonerA], preferences);
    const second = recommend([soonerA, later, soonerB], preferences);

    expect(ids(first.recommendations)).toEqual([soonerA.id, soonerB.id, later.id]);
    expect(first).toEqual(second);
  });

  it('lowers the score of out-of-budget events but keeps them by default', () => {
    const inBudget = event({ priceInPaise: 40_000 });
    const tooExpensive = event({ priceInPaise: 400_000 });

    const result = recommend([inBudget, tooExpensive], prefs({ interests: ['Music'], maxBudgetInPaise: 50_000 }));

    expect(ids(result.recommendations)).toEqual([inBudget.id, tooExpensive.id]);
    expect(result.recommendations[0].score - result.recommendations[1].score).toBe(20);
  });

  it('excludes out-of-budget events when the user asks for budget matches only', () => {
    const inBudget = event({ priceInPaise: 40_000 });
    const tooExpensive = event({ priceInPaise: 400_000 });

    const result = recommend(
      [inBudget, tooExpensive],
      prefs({ interests: ['Music'], maxBudgetInPaise: 50_000, onlyWithinBudget: true }),
    );

    expect(ids(result.recommendations)).toEqual([inBudget.id]);
  });

  it('only recommends events that match at least one preference once a profile exists', () => {
    const music = event({ category: 'Music', city: 'Pune' });
    const unrelated = event({ category: 'Sports', city: 'Pune' });

    const result = recommend([music, unrelated], prefs({ interests: ['Music'] }));

    expect(result.personalized).toBe(true);
    expect(ids(result.recommendations)).toEqual([music.id]);
  });

  it('gives users with no preferences the upcoming events soonest first, without sections', () => {
    const later = event({ date: daysAfterNow(25) });
    const soon = event({ date: daysAfterNow(2) });
    const soldOut = event({ date: daysAfterNow(1), availableSeats: 0 });

    const result = recommend([later, soldOut, soon], NO_PREFERENCES);

    expect(result.personalized).toBe(false);
    expect(ids(result.recommendations)).toEqual([soon.id, later.id]);
    for (const section of Object.values(result.sections)) {
      expect(section.eventIds).toEqual([]);
    }
  });

  it('treats a missing profile the same as an empty one', () => {
    const soon = event({ date: daysAfterNow(2) });
    expect(recommend([soon], null)).toEqual(recommend([soon], NO_PREFERENCES));
  });

  it('works with an incomplete profile (a city and nothing else)', () => {
    const inCity = event({ city: 'Pune', category: 'Comedy' });
    const elsewhere = event({ city: 'Mumbai', category: 'Comedy' });

    const result = recommend([inCity, elsewhere], prefs({ preferredCity: 'Pune' }));

    expect(ids(result.recommendations)).toEqual([inCity.id]);
    expect(result.recommendations[0].breakdown).toMatchObject({ interest: 0, city: 25, budget: 0 });
    expect(result.sections.interests.eventIds).toEqual([]);
    expect(result.sections.budget.eventIds).toEqual([]);
  });

  it('returns each event once even if it appears twice in the input', () => {
    const music = event();

    const result = recommend([music, { ...music }], prefs({ interests: ['Music'] }));

    expect(ids(result.recommendations)).toEqual([music.id]);
  });

  it('never repeats an event across sections, and fills them in order', () => {
    const preferences = prefs({ interests: ['Music'], preferredCity: 'Mumbai', maxBudgetInPaise: 50_000 });
    const events = [
      // Five events match everything, so the best four fill "Best matches".
      ...Array.from({ length: 5 }, (_, index) => event({ name: `All ${index}`, date: daysAfterNow(3 + index) })),
      event({ name: 'Interest only', city: 'Pune', priceInPaise: 900_000 }),
      event({ name: 'Budget only', category: 'Sports', city: 'Pune', priceInPaise: 10_000 }),
      event({ name: 'City only', category: 'Sports', priceInPaise: 900_000 }),
    ];

    const { sections, recommendations } = recommend(events, preferences);
    const nameOf = (id) => recommendations.find((item) => item.event.id === id).event.name;

    expect(sections.bestMatches.eventIds.map(nameOf)).toEqual(['All 0', 'All 1', 'All 2', 'All 3']);
    expect(sections.interests.eventIds.map(nameOf)).toEqual(['All 4', 'Interest only']);
    expect(sections.budget.eventIds.map(nameOf)).toEqual(['Budget only']);
    expect(sections.city.eventIds.map(nameOf)).toEqual(['City only']);

    const shown = Object.values(sections).flatMap((section) => section.eventIds);
    expect(new Set(shown).size).toBe(shown.length);
  });

  it('reports how many recommendations match each preference before de-duplication', () => {
    const preferences = prefs({ interests: ['Music'], preferredCity: 'Mumbai' });
    const events = [event(), event(), event({ category: 'Sports' })];

    const { sections } = recommend(events, preferences);

    expect(sections.interests.total).toBe(2);
    expect(sections.city.total).toBe(3);
    expect(sections.budget.total).toBe(0);
  });

  it('does not change the events it is given', () => {
    const events = [event({ date: daysAfterNow(4) }), event({ date: daysAfterNow(2) })];
    const copy = structuredClone(events);

    recommend(events, prefs({ interests: ['Music'] }));

    expect(events).toEqual(copy);
  });

  it('caps the number of recommendations at the configured limit', () => {
    const events = Array.from({ length: 6 }, () => event());
    const config = { ...DEFAULT_SCORING, limit: 4 };

    const result = recommend(events, prefs({ interests: ['Music'] }), { config });

    expect(result.recommendations).toHaveLength(4);
  });
});

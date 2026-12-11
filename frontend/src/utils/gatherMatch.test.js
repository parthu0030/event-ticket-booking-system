import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { CATEGORY_NAMES } from './categories.js';
import {
  EMPTY_FORM,
  INTEREST_OPTIONS,
  buildMatchSections,
  cityOptions,
  describeBudget,
  formToPayload,
  formatMatchScore,
  hasPreferences,
  matchScoreLabel,
  preferencesToForm,
  toggleInterest,
  validatePreferencesForm,
} from './gatherMatch.js';

const NO_PREFERENCES = {
  interests: [],
  preferredCity: null,
  minBudgetInPaise: null,
  maxBudgetInPaise: null,
  onlyWithinBudget: false,
  saved: false,
  updatedAt: null,
};
const prefs = (overrides = {}) => ({ ...NO_PREFERENCES, ...overrides });
const form = (overrides = {}) => ({ ...EMPTY_FORM, ...overrides });

describe('INTEREST_OPTIONS', () => {
  it('offers exactly the event categories, so every interest can match a real event', () => {
    assert.deepEqual(INTEREST_OPTIONS, CATEGORY_NAMES);
  });
});

describe('toggleInterest', () => {
  it('adds an interest at the end and removes it again', () => {
    const added = toggleInterest(['Music'], 'Comedy');
    assert.deepEqual(added, ['Music', 'Comedy']);
    assert.deepEqual(toggleInterest(added, 'Music'), ['Comedy']);
  });

  it('does not change the list it is given', () => {
    const interests = ['Music'];
    toggleInterest(interests, 'Sports');
    assert.deepEqual(interests, ['Music']);
  });
});

describe('preferencesToForm', () => {
  it('starts empty when there are no preferences', () => {
    assert.deepEqual(preferencesToForm(undefined), EMPTY_FORM);
    assert.deepEqual(preferencesToForm(NO_PREFERENCES), EMPTY_FORM);
  });

  it('shows budgets in whole rupees', () => {
    const result = preferencesToForm(
      prefs({ interests: ['Music'], preferredCity: 'Pune', minBudgetInPaise: 0, maxBudgetInPaise: 150_000, onlyWithinBudget: true }),
    );
    assert.deepEqual(result, {
      interests: ['Music'],
      preferredCity: 'Pune',
      minBudget: '0',
      maxBudget: '1500',
      onlyWithinBudget: true,
    });
  });
});

describe('validatePreferencesForm', () => {
  it('accepts an empty form (personalisation is optional)', () => {
    assert.deepEqual(validatePreferencesForm(EMPTY_FORM), {});
  });

  it('accepts a valid range, including an equal minimum and maximum', () => {
    assert.deepEqual(validatePreferencesForm(form({ minBudget: '500', maxBudget: '1500' })), {});
    assert.deepEqual(validatePreferencesForm(form({ minBudget: '0', maxBudget: '0' })), {});
  });

  it('rejects a minimum above the maximum', () => {
    assert.deepEqual(validatePreferencesForm(form({ minBudget: '2000', maxBudget: '1000' })), {
      maxBudget: 'Maximum must be at least the minimum',
    });
  });

  it('rejects amounts that are not whole, non-negative rupees', () => {
    for (const value of ['-5', '12.5', 'abc', '1e3']) {
      assert.equal(validatePreferencesForm(form({ maxBudget: value })).maxBudget, 'Enter a whole number of rupees, 0 or more');
    }
  });

  it('rejects amounts above the ticket price limit', () => {
    assert.equal(validatePreferencesForm(form({ minBudget: '100001' })).minBudget, 'Budget cannot exceed ₹1,00,000');
  });

  it('needs a budget before "only within my budget" can be chosen', () => {
    assert.deepEqual(validatePreferencesForm(form({ onlyWithinBudget: true })), {
      onlyWithinBudget: 'Set a minimum or maximum budget first',
    });
  });

  it('rejects a one-letter city', () => {
    assert.equal(validatePreferencesForm(form({ preferredCity: 'X' })).preferredCity, 'Enter at least 2 characters');
  });
});

describe('formToPayload', () => {
  it('sends paise, a trimmed city and null for anything not set', () => {
    assert.deepEqual(formToPayload(form({ interests: ['Sports'], preferredCity: '  Pune ', maxBudget: '1500' })), {
      interests: ['Sports'],
      preferredCity: 'Pune',
      minBudgetInPaise: null,
      maxBudgetInPaise: 150_000,
      onlyWithinBudget: false,
    });
  });

  it('sends an empty form as an empty profile', () => {
    assert.deepEqual(formToPayload(EMPTY_FORM), {
      interests: [],
      preferredCity: null,
      minBudgetInPaise: null,
      maxBudgetInPaise: null,
      onlyWithinBudget: false,
    });
  });

  it('keeps 0 as a real budget bound', () => {
    assert.equal(formToPayload(form({ minBudget: '0' })).minBudgetInPaise, 0);
  });
});

describe('hasPreferences', () => {
  it('is true once any interest, city or budget bound is set', () => {
    assert.equal(hasPreferences(NO_PREFERENCES), false);
    assert.equal(hasPreferences(undefined), false);
    assert.equal(hasPreferences(prefs({ interests: ['Music'] })), true);
    assert.equal(hasPreferences(prefs({ preferredCity: 'Pune' })), true);
    assert.equal(hasPreferences(prefs({ minBudgetInPaise: 0 })), true);
  });
});

describe('describeBudget', () => {
  it('describes every shape of budget', () => {
    assert.equal(describeBudget(NO_PREFERENCES), 'Any budget');
    assert.equal(describeBudget(prefs({ maxBudgetInPaise: 150_000 })), 'Up to ₹1,500');
    assert.equal(describeBudget(prefs({ minBudgetInPaise: 50_000 })), 'From ₹500');
    assert.equal(describeBudget(prefs({ minBudgetInPaise: 50_000, maxBudgetInPaise: 150_000 })), '₹500 – ₹1,500');
    assert.equal(describeBudget(prefs({ minBudgetInPaise: 0, maxBudgetInPaise: 0 })), 'Free events only');
  });
});

describe('cityOptions', () => {
  it('lists the event cities and keeps a saved city that has no events right now', () => {
    assert.deepEqual(cityOptions(['Mumbai', 'Pune'], 'Agra'), ['Agra', 'Mumbai', 'Pune']);
  });

  it('does not repeat a saved city that is already listed, whatever its case', () => {
    assert.deepEqual(cityOptions(['Mumbai', 'Pune'], 'mumbai'), ['Mumbai', 'Pune']);
    assert.deepEqual(cityOptions(['Mumbai'], null), ['Mumbai']);
  });
});

describe('match score display', () => {
  it('shows the real score out of the real maximum', () => {
    assert.equal(formatMatchScore(96, 100), '96/100');
    assert.equal(matchScoreLabel(96, 100), 'Match score 96 out of 100');
  });
});

describe('buildMatchSections', () => {
  const event = (id) => ({ id, name: `Event ${id}` });
  const item = (id) => ({ event: event(id), score: 50, breakdown: {}, matches: {}, reasons: [] });
  const section = (eventIds, total = eventIds.length) => ({ eventIds, total });
  const data = (overrides = {}) => ({
    personalized: true,
    preferences: prefs({ interests: ['Music', 'Comedy'], preferredCity: 'Mumbai', maxBudgetInPaise: 150_000 }),
    recommendations: ['a', 'b', 'c', 'd', 'e'].map(item),
    sections: {
      bestMatches: section(['a', 'b']),
      interests: section(['c']),
      budget: section(['d']),
      city: section(['e']),
    },
    ...overrides,
  });

  it('returns no sections for a user without preferences', () => {
    assert.deepEqual(buildMatchSections(data({ personalized: false, preferences: NO_PREFERENCES })), []);
  });

  it('builds the four sections in order with their events', () => {
    const result = buildMatchSections(data());

    assert.deepEqual(
      result.map((entry) => [entry.key, entry.title, entry.status, entry.items.map((value) => value.event.id)]),
      [
        ['bestMatches', 'Best Matches', 'items', ['a', 'b']],
        ['interests', 'Based on Your Interests', 'items', ['c']],
        ['budget', 'Within Your Budget', 'items', ['d']],
        ['city', 'Happening in Your City', 'items', ['e']],
      ],
    );
    assert.equal(result[1].description, 'Music, Comedy');
    assert.equal(result[2].description, 'Up to ₹1,500');
    assert.equal(result[3].description, 'Events in Mumbai');
  });

  it('leaves out sections for preferences the user has not set', () => {
    const result = buildMatchSections(
      data({ preferences: prefs({ preferredCity: 'Mumbai' }), sections: { ...data().sections, interests: section([]), budget: section([]) } }),
    );
    assert.deepEqual(
      result.map((entry) => entry.key),
      ['bestMatches', 'city'],
    );
  });

  it('shows an honest empty state when nothing matches a preference', () => {
    const result = buildMatchSections(data({ sections: { ...data().sections, city: section([], 0) } }));
    const city = result.find((entry) => entry.key === 'city');

    assert.equal(city.status, 'empty');
    assert.deepEqual(city.items, []);
    assert.equal(city.emptyMessage, 'No upcoming events in Mumbai right now.');
  });

  it('hides a section whose matches are all shown in an earlier section', () => {
    const result = buildMatchSections(data({ sections: { ...data().sections, budget: section([], 3) } }));
    assert.equal(
      result.some((entry) => entry.key === 'budget'),
      false,
    );
  });

  it('shows an empty Best Matches state when no event matches any preference', () => {
    const empty = { bestMatches: section([], 0), interests: section([], 0), budget: section([], 0), city: section([], 0) };
    const result = buildMatchSections(data({ recommendations: [], sections: empty }));

    assert.equal(result[0].key, 'bestMatches');
    assert.equal(result[0].status, 'empty');
  });

  it('skips ids it cannot find instead of inventing a card', () => {
    const result = buildMatchSections(data({ sections: { ...data().sections, bestMatches: section(['a', 'missing']) } }));
    assert.deepEqual(
      result[0].items.map((value) => value.event.id),
      ['a'],
    );
  });
});

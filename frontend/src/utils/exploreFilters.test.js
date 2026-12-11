import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  dateDraftFromFilters,
  dateDraftToFilters,
  dateFilterLabel,
  priceFilterLabel,
  readExploreState,
  sortEvents,
  toSearchParams,
  validateDraft,
} from './exploreFilters.js';

const params = (query) => new URLSearchParams(query);

describe('readExploreState', () => {
  it('returns empty filters and the default sort for an empty URL', () => {
    assert.deepEqual(readExploreState(params('')), {
      q: '',
      category: '',
      date: '',
      from: '',
      to: '',
      minPrice: '',
      maxPrice: '',
      sort: 'recommended',
      page: 1,
    });
  });

  it('keeps valid values', () => {
    const state = readExploreState(
      params('q=jazz&category=Music&from=2026-12-17&to=2026-12-24&minPrice=500&maxPrice=1500&sort=price-asc&page=2'),
    );
    assert.deepEqual(state, {
      q: 'jazz',
      category: 'Music',
      date: '',
      from: '2026-12-17',
      to: '2026-12-24',
      minPrice: '500',
      maxPrice: '1500',
      sort: 'price-asc',
      page: 2,
    });
  });

  it('trims the search text and limits it to 100 characters, like the API', () => {
    assert.equal(readExploreState(params('q=%20%20jazz%20%20')).q, 'jazz');
    assert.equal(readExploreState(params(`q=${'a'.repeat(150)}`)).q.length, 100);
  });

  it('ignores values the API would reject', () => {
    const state = readExploreState(
      params('category=Opera&date=someday&from=2026-13-45&to=tomorrow&minPrice=-5&maxPrice=abc&sort=random&page=0'),
    );
    assert.equal(state.category, '');
    assert.equal(state.date, '');
    assert.equal(state.from, '');
    assert.equal(state.to, '');
    assert.equal(state.minPrice, '');
    assert.equal(state.maxPrice, '');
    assert.equal(state.sort, 'recommended');
    assert.equal(state.page, 1);
  });

  it('keeps a date preset only when no custom dates are set', () => {
    assert.equal(readExploreState(params('date=weekend')).date, 'weekend');
    const state = readExploreState(params('date=weekend&from=2026-12-17'));
    assert.equal(state.date, '');
    assert.equal(state.from, '2026-12-17');
  });

  it('drops an end date before the start date and a maximum price below the minimum', () => {
    const state = readExploreState(params('from=2026-12-24&to=2026-12-17&minPrice=1500&maxPrice=500'));
    assert.equal(state.from, '2026-12-24');
    assert.equal(state.to, '');
    assert.equal(state.minPrice, '1500');
    assert.equal(state.maxPrice, '');
  });

  it('normalises prices to whole rupees without leading zeros', () => {
    assert.equal(readExploreState(params('minPrice=0500')).minPrice, '500');
    assert.equal(readExploreState(params('maxPrice=0')).maxPrice, '0');
  });
});

describe('toSearchParams', () => {
  const empty = readExploreState(params(''));

  it('sends only the parameters GET /api/events/search supports', () => {
    const filters = readExploreState(params('q=jazz&category=Music&from=2026-12-17&to=2026-12-17&minPrice=500&maxPrice=1500'));
    const result = toSearchParams(filters, 'Mumbai');
    assert.deepEqual(Object.keys(result).sort(), [
      'category',
      'city',
      'from',
      'maxPriceInPaise',
      'minPriceInPaise',
      'q',
      'to',
    ]);
  });

  it('leaves every parameter undefined when nothing is filtered', () => {
    const result = toSearchParams(empty, '');
    assert.ok(Object.values(result).every((value) => value === undefined));
  });

  it('converts whole rupees to paise', () => {
    const result = toSearchParams({ ...empty, minPrice: '500', maxPrice: '0' }, '');
    assert.equal(result.minPriceInPaise, 50000);
    assert.equal(result.maxPriceInPaise, 0);
  });

  it('turns a single day into the whole local day', () => {
    const result = toSearchParams({ ...empty, from: '2026-12-17', to: '2026-12-17' }, '');
    assert.equal(result.from, new Date('2026-12-17T00:00:00').toISOString());
    assert.equal(result.to, new Date('2026-12-17T23:59:59.999').toISOString());
  });

  it('turns a date preset into a range starting now', () => {
    const now = new Date('2026-12-16T10:00:00');
    const result = toSearchParams({ ...empty, date: 'week' }, '', now);
    assert.equal(result.from, now.toISOString());
    assert.equal(result.to, new Date('2026-12-23T23:59:59.999').toISOString());
  });

  it('passes the search text, category and city through', () => {
    const result = toSearchParams({ ...empty, q: 'jazz', category: 'Music' }, 'Mumbai');
    assert.equal(result.q, 'jazz');
    assert.equal(result.category, 'Music');
    assert.equal(result.city, 'Mumbai');
  });
});

describe('sortEvents', () => {
  const events = [
    { id: 'a', date: '2026-12-20T14:00:00.000Z', priceInPaise: 90000, isFeatured: false },
    { id: 'b', date: '2026-12-18T14:00:00.000Z', priceInPaise: 50000, isFeatured: false },
    { id: 'c', date: '2026-12-25T14:00:00.000Z', priceInPaise: 50000, isFeatured: true },
    { id: 'd', date: '2026-12-22T14:00:00.000Z', priceInPaise: 0, isFeatured: true },
  ];
  const ids = (list) => list.map((event) => event.id);

  it('recommended: featured events first, then the soonest', () => {
    assert.deepEqual(ids(sortEvents(events, 'recommended')), ['d', 'c', 'b', 'a']);
  });

  it('date: earliest first', () => {
    assert.deepEqual(ids(sortEvents(events, 'date')), ['b', 'a', 'd', 'c']);
  });

  it('price: low to high, ties by date', () => {
    assert.deepEqual(ids(sortEvents(events, 'price-asc')), ['d', 'b', 'c', 'a']);
  });

  it('price: high to low, ties by date', () => {
    assert.deepEqual(ids(sortEvents(events, 'price-desc')), ['a', 'b', 'c', 'd']);
  });

  it('does not change the list it is given', () => {
    const copy = [...events];
    sortEvents(events, 'price-desc');
    assert.deepEqual(events, copy);
  });
});

describe('filter labels', () => {
  it('describes date filters', () => {
    assert.equal(dateFilterLabel({ date: '', from: '', to: '' }), '');
    assert.equal(dateFilterLabel({ date: 'weekend', from: '', to: '' }), 'This weekend');
    assert.equal(dateFilterLabel({ date: '', from: '2026-12-17', to: '2026-12-17' }), 'Thu, 17 Dec');
    assert.equal(dateFilterLabel({ date: '', from: '2026-12-17', to: '2026-12-24' }), '17 Dec – 24 Dec');
    assert.equal(dateFilterLabel({ date: '', from: '2026-12-17', to: '' }), 'From 17 Dec');
    assert.equal(dateFilterLabel({ date: '', from: '', to: '2026-12-24' }), 'Until 24 Dec');
  });

  it('describes price filters in rupees', () => {
    assert.equal(priceFilterLabel({ minPrice: '', maxPrice: '' }), '');
    assert.equal(priceFilterLabel({ minPrice: '0', maxPrice: '0' }), 'Free');
    assert.equal(priceFilterLabel({ minPrice: '500', maxPrice: '1500' }), '₹500 – ₹1,500');
    assert.equal(priceFilterLabel({ minPrice: '3000', maxPrice: '' }), '₹3,000 and above');
    assert.equal(priceFilterLabel({ minPrice: '', maxPrice: '500' }), 'Up to ₹500');
  });
});

describe('date drafts', () => {
  it('reads a preset, a single day and a range from the filters', () => {
    assert.deepEqual(dateDraftFromFilters({ date: 'today', from: '', to: '' }), { mode: 'today', day: '', from: '', to: '' });
    assert.deepEqual(dateDraftFromFilters({ date: '', from: '2026-12-17', to: '2026-12-17' }), {
      mode: 'day',
      day: '2026-12-17',
      from: '',
      to: '',
    });
    assert.deepEqual(dateDraftFromFilters({ date: '', from: '2026-12-17', to: '' }), {
      mode: 'range',
      day: '',
      from: '2026-12-17',
      to: '',
    });
  });

  it('writes a draft back as URL filters', () => {
    assert.deepEqual(dateDraftToFilters({ mode: 'weekend', day: '', from: '', to: '' }), { date: 'weekend', from: '', to: '' });
    assert.deepEqual(dateDraftToFilters({ mode: 'day', day: '2026-12-17', from: '', to: '' }), {
      date: '',
      from: '2026-12-17',
      to: '2026-12-17',
    });
    assert.deepEqual(dateDraftToFilters({ mode: 'range', day: '', from: '2026-12-17', to: '2026-12-24' }), {
      date: '',
      from: '2026-12-17',
      to: '2026-12-24',
    });
    assert.deepEqual(dateDraftToFilters({ mode: 'day', day: '', from: '', to: '' }), { date: '', from: '', to: '' });
  });
});

describe('validateDraft', () => {
  const anyDate = { mode: '', day: '', from: '', to: '' };

  it('accepts an empty or sensible draft', () => {
    assert.deepEqual(validateDraft({ date: anyDate, minPrice: '', maxPrice: '' }), {});
    assert.deepEqual(validateDraft({ date: anyDate, minPrice: '500', maxPrice: '500' }), {});
  });

  it('rejects prices that are not whole rupees', () => {
    assert.ok(validateDraft({ date: anyDate, minPrice: '4.5', maxPrice: '' }).price);
    assert.ok(validateDraft({ date: anyDate, minPrice: '', maxPrice: '-1' }).price);
  });

  it('rejects a minimum above the maximum', () => {
    assert.ok(validateDraft({ date: anyDate, minPrice: '1500', maxPrice: '500' }).price);
  });

  it('rejects an end date before the start date', () => {
    const date = { mode: 'range', day: '', from: '2026-12-24', to: '2026-12-17' };
    assert.ok(validateDraft({ date, minPrice: '', maxPrice: '' }).date);
  });
});
